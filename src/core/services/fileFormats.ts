import { deflateRawSync, inflateRawSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  return table;
})();
function crc32(data: Buffer): number { let c = 0xffffffff; for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zip(files: Record<string, string | Buffer>): Buffer {
  const locals: Buffer[] = []; const centrals: Buffer[] = []; let offset = 0;
  for (const [name, raw] of Object.entries(files)) {
    const filename = Buffer.from(name); const data = Buffer.isBuffer(raw) ? raw : Buffer.from(raw, 'utf8');
    const stored = name === 'mimetype'; const compressed = stored ? data : deflateRawSync(data); const method = stored ? 0 : 8; const crc = crc32(data);
    const local = Buffer.alloc(30 + filename.length); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(method, 8); local.writeUInt32LE(crc, 14); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(filename.length, 26); filename.copy(local, 30);
    locals.push(local, compressed);
    const central = Buffer.alloc(46 + filename.length); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(method, 10); central.writeUInt32LE(crc, 16); central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(filename.length, 28); central.writeUInt32LE(offset, 42); filename.copy(central, 46); centrals.push(central);
    offset += local.length + compressed.length;
  }
  const centralData = Buffer.concat(centrals); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(centralData.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralData, end]);
}
function unzip(buffer: Buffer, wanted: string): string {
  let eocd = -1; for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65558); i--) if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('El archivo comprimido no es válido.');
  const count = buffer.readUInt16LE(eocd + 10); let p = buffer.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(p) !== 0x02014b50) throw new Error('Estructura ZIP inválida.');
    const method = buffer.readUInt16LE(p + 10); const size = buffer.readUInt32LE(p + 20); const nameLen = buffer.readUInt16LE(p + 28); const extraLen = buffer.readUInt16LE(p + 30); const commentLen = buffer.readUInt16LE(p + 32); const localOffset = buffer.readUInt32LE(p + 42);
    const name = buffer.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    if (name === wanted) {
      const localName = buffer.readUInt16LE(localOffset + 26); const localExtra = buffer.readUInt16LE(localOffset + 28); const start = localOffset + 30 + localName + localExtra; const compressed = buffer.subarray(start, start + size);
      return (method === 8 ? inflateRawSync(compressed) : compressed).toString('utf8');
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`No se encontró ${wanted} en el archivo.`);
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
function xmlToHtml(xml: string, kind: 'docx' | 'odt'): string {
  const paragraphs: string[] = [];
  const regex = kind === 'docx' ? /<w:p\b[\s\S]*?<\/w:p>/g : /<text:(?:h|p)\b[\s\S]*?<\/text:(?:h|p)>/g;
  for (const p of xml.match(regex) ?? []) {
    const isHeading = kind === 'docx' ? /w:pStyle[^>]*w:val="Heading([1-3])"/.test(p) : /text:h/.test(p);
    const level = kind === 'docx' ? (p.match(/Heading([1-3])/)?.[1] ?? '1') : (p.match(/text:outline-level="(\d)"/)?.[1] ?? '1');
    const runs = kind === 'docx' ? [...p.matchAll(/<w:r\b[\s\S]*?<\/w:r>/g)].map(m => {
      const r = m[0]; let t = [...r.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map(x => esc(unesc(x[1]))).join('');
      if (/w:b\b/.test(r)) t = `<strong>${t}</strong>`; if (/w:i\b/.test(r)) t = `<em>${t}</em>`; if (/w:u\b/.test(r)) t = `<u>${t}</u>`; return t;
    }).join('') : [...p.matchAll(/<text:span([^>]*)>([\s\S]*?)<\/text:span>|<text:s\b[^>]*\/?>|<text:tab\b[^>]*\/?>|([^<]+)/g)].map(m => {
      if (m[2] !== undefined) { const value = m[2]; const style = m[1]; return /BoldItalic/i.test(style) ? `<strong><em>${value}</em></strong>` : /Bold/i.test(style) ? `<strong>${value}</strong>` : /Italic/i.test(style) ? `<em>${value}</em>` : /Underline/i.test(style) ? `<u>${value}</u>` : value; }
      return m[0].startsWith('<text:s') ? ' ' : m[0].startsWith('<text:tab') ? '\t' : esc(unesc(m[3] ?? ''));
    }).join('');
    const plain = kind === 'docx' ? [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map(m => unesc(m[1])).join('') : runs.replace(/<[^>]+>/g, '');
    paragraphs.push(isHeading ? `<h${Math.min(3, Number(level))}>${runs || esc(plain)}</h${Math.min(3, Number(level))}>` : `<p>${runs || esc(plain)}</p>`);
  }
  return paragraphs.join('\n') || '<p></p>';
}
function htmlToPlainBlocks(html: string): Array<{tag:string;text:string;inner:string}> {
  const blocks: Array<{tag:string;text:string;inner:string}> = []; const re = /<(h[1-3]|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi; let m: RegExpExecArray | null;
  while ((m = re.exec(html))) { const text = m[2].replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'); blocks.push({tag:m[1].toLowerCase(),text,inner:m[2]}); }
  if (!blocks.length) blocks.push({tag:'p',text:html.replace(/<[^>]+>/g,''),inner:html}); return blocks;
}
function htmlRunsToDocx(html: string): string {
  const tokens = html.match(/<[^>]+>|[^<]+/g) ?? [];
  const state = { bold: false, italic: false, underline: false, strike: false };
  const runs: string[] = [];
  for (const token of tokens) {
    const tag = token.toLowerCase();
    if (tag === '<strong>' || tag === '<b>') state.bold = true;
    else if (tag === '</strong>' || tag === '</b>') state.bold = false;
    else if (tag === '<em>' || tag === '<i>') state.italic = true;
    else if (tag === '</em>' || tag === '</i>') state.italic = false;
    else if (tag === '<u>') state.underline = true;
    else if (tag === '</u>') state.underline = false;
    else if (tag === '<s>' || tag === '<strike>') state.strike = true;
    else if (tag === '</s>' || tag === '</strike>') state.strike = false;
    else if (tag.startsWith('<br')) runs.push('<w:r><w:br/></w:r>');
    else if (!token.startsWith('<')) {
      const text = token.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      if (!text) continue;
      const props = `${state.bold ? '<w:b/>' : ''}${state.italic ? '<w:i/>' : ''}${state.underline ? '<w:u w:val="single"/>' : ''}${state.strike ? '<w:strike/>' : ''}`;
      runs.push(`<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`);
    }
  }
  return runs.join('') || '<w:r><w:t></w:t></w:r>';
}
function htmlRunsToOdt(html: string): string {
  const tokens = html.match(/<[^>]+>|[^<]+/g) ?? [];
  const state = { bold: false, italic: false, underline: false };
  const runs: string[] = [];
  for (const token of tokens) {
    const tag = token.toLowerCase();
    if (tag === '<strong>' || tag === '<b>') state.bold = true;
    else if (tag === '</strong>' || tag === '</b>') state.bold = false;
    else if (tag === '<em>' || tag === '<i>') state.italic = true;
    else if (tag === '</em>' || tag === '</i>') state.italic = false;
    else if (tag === '<u>') state.underline = true;
    else if (tag === '</u>') state.underline = false;
    else if (tag.startsWith('<br')) runs.push('<text:line-break/>');
    else if (!token.startsWith('<')) {
      const text = token.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      if (!text) continue;
      const style = state.bold && state.italic ? 'BoldItalic' : state.bold ? 'Bold' : state.italic ? 'Italic' : state.underline ? 'Underline' : '';
      runs.push(style ? `<text:span text:style-name="${style}">${esc(text)}</text:span>` : esc(text));
    }
  }
  return runs.join('') || ' ';
}
function docxFromHtml(html: string): Buffer {
  const body = htmlToPlainBlocks(html).map(({tag,inner}) => { const style = /^h[1-3]$/.test(tag) ? `<w:pPr><w:pStyle w:val="Heading${tag[1]}"/></w:pPr>` : ''; return `<w:p>${style}${htmlRunsToDocx(inner)}</w:p>`; }).join('');
  return zip({'[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>','_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr/></w:body></w:document>`, 'word/_rels/document.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>', 'word/styles.xml':'<?xml version="1.0"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style></w:styles>'});
}
function odtFromHtml(html: string): Buffer {
  const body = htmlToPlainBlocks(html).map(({tag,inner}) => /^h[1-3]$/.test(tag) ? `<text:h text:outline-level="${tag[1]}">${htmlRunsToOdt(inner)}</text:h>` : `<text:p>${htmlRunsToOdt(inner)}</text:p>`).join('');
  return zip({'mimetype':Buffer.from('application/vnd.oasis.opendocument.text'),'content.xml':`<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:text>${body}</office:text></office:body></office:document-content>`,'styles.xml':'<?xml version="1.0"?><office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2"><office:styles><style:style style:name="Bold" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style><style:style style:name="Italic" style:family="text"><style:text-properties fo:font-style="italic"/></style:style><style:style style:name="BoldItalic" style:family="text"><style:text-properties fo:font-weight="bold" fo:font-style="italic"/></style:style><style:style style:name="Underline" style:family="text"><style:text-properties style:text-underline-style="solid"/></style:style></office:styles></office:document-styles>', 'META-INF/manifest.xml':'<?xml version="1.0"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>'});
}
export function importOfficeFile(fileName: string, bytes: Buffer): { title: string; html: string } {
  const ext = fileName.toLowerCase().split('.').pop();
  if (ext === 'docx') return { title: fileName.replace(/\.docx$/i,''), html: xmlToHtml(unzip(bytes,'word/document.xml'),'docx') };
  if (ext === 'odt') return { title: fileName.replace(/\.odt$/i,''), html: xmlToHtml(unzip(bytes,'content.xml'),'odt') };
  throw new Error('Formato no compatible. Selecciona un archivo .docx o .odt.');
}
export function exportOfficeFile(format: 'docx'|'odt', html: string): Buffer { return format === 'docx' ? docxFromHtml(html) : odtFromHtml(html); }
