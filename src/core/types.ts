// Tipos del núcleo. Las plantillas (historia / SRS) son solo datos que usan estos tipos.

export type UUID = string;
export type ISODate = string;

export type FieldType =
  | 'text' | 'longtext' | 'number' | 'date' | 'boolean'
  | 'select' | 'multiselect' | 'relation' | 'url';

export interface FieldDef {
  key: string;                 // 'priority'
  label: string;               // 'Prioridad'
  type: FieldType;
  required?: boolean;
  options?: string[];          // select / multiselect
  relationTypeKey?: string;    // relation: a qué tipo apunta
}

export interface EntityType {
  id: UUID;
  workspaceId: UUID;
  key: string;
  name: string;
  icon?: string;
  color?: string;
  codePrefix?: string;         // 'RF'
  fields: FieldDef[];
  sortOrder: number;
}

export interface Entity {
  id: UUID;
  workspaceId: UUID;
  typeId: UUID;
  code?: string;
  title: string;
  data: Record<string, unknown>;
  documentId?: UUID;
  createdAt: ISODate;
  updatedAt: ISODate;
  deletedAt?: ISODate;
}

export interface LinkType {
  id: UUID;
  key: string;
  name: string;
  inverseName?: string;
  color?: string;
}

export interface Link {
  id: UUID;
  sourceId: UUID;
  targetId: UUID;
  linkTypeId: UUID;
  note?: string;
}

// Una plantilla es un paquete de tipos y conexiones iniciales.
export interface TemplatePack {
  key: 'story' | 'srs' | 'blank';
  name: string;
  entityTypes: Omit<EntityType, 'id' | 'workspaceId'>[];
  linkTypes: Omit<LinkType, 'id'>[];
}

export const storyTemplate: TemplatePack = {
  key: 'story',
  name: 'Historia',
  entityTypes: [
    { key: 'character', name: 'Personajes', color: '#ff5252', sortOrder: 0,
      fields: [{ key: 'age', label: 'Edad', type: 'number' },
               { key: 'species', label: 'Especie', type: 'relation', relationTypeKey: 'species' }] },
    { key: 'glossary', name: 'Glosario', color: '#ff7a45', sortOrder: 1, fields: [] },
    { key: 'place', name: 'Lugares', color: '#6fd13e', sortOrder: 2, fields: [] },
    { key: 'group', name: 'Grupos', color: '#5a3a00', sortOrder: 3, fields: [] },
    { key: 'rule', name: 'Poderes y reglas', color: '#ff7a45', sortOrder: 4, fields: [] },
    { key: 'event', name: 'Eventos', color: '#0a6ee0', sortOrder: 5,
      fields: [{ key: 'when', label: 'Fecha', type: 'date' }] },
    { key: 'species', name: 'Especies', color: '#35cfc8', sortOrder: 6, fields: [] },
  ],
  linkTypes: [
    { key: 'appears_in', name: 'aparece en', inverseName: 'tiene a' },
    { key: 'member_of', name: 'pertenece a', inverseName: 'incluye a' },
    { key: 'related_to', name: 'se relaciona con' },
  ],
};

export const srsTemplate: TemplatePack = {
  key: 'srs',
  name: 'SRS',
  entityTypes: [
    { key: 'functional', name: 'Requisitos funcionales', codePrefix: 'RF', sortOrder: 0,
      fields: [
        { key: 'priority', label: 'Prioridad', type: 'select', options: ['Alta', 'Media', 'Baja'] },
        { key: 'status', label: 'Estado', type: 'select', options: ['Borrador', 'Aprobado', 'Implementado'] },
        { key: 'source', label: 'Fuente', type: 'text' },
      ] },
    { key: 'nonfunctional', name: 'Requisitos no funcionales', codePrefix: 'RNF', sortOrder: 1,
      fields: [{ key: 'category', label: 'Categoría', type: 'select',
                 options: ['Rendimiento', 'Seguridad', 'Usabilidad', 'Disponibilidad'] }] },
    { key: 'actor', name: 'Actores', codePrefix: 'ACT', sortOrder: 2, fields: [] },
    { key: 'usecase', name: 'Casos de uso', codePrefix: 'CU', sortOrder: 3, fields: [] },
    { key: 'risk', name: 'Riesgos', codePrefix: 'RS', sortOrder: 4,
      fields: [{ key: 'impact', label: 'Impacto', type: 'select', options: ['Alto', 'Medio', 'Bajo'] }] },
    { key: 'glossary', name: 'Glosario', sortOrder: 5, fields: [] },
  ],
  linkTypes: [
    { key: 'depends_on', name: 'depende de', inverseName: 'es requerido por' },
    { key: 'verifies', name: 'verifica', inverseName: 'es verificado por' },
    { key: 'derives_from', name: 'se deriva de', inverseName: 'origina' },
    { key: 'conflicts', name: 'contradice a' },
  ],
};
