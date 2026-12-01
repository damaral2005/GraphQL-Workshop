import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Genera los tipos de TypeScript de los resolvers a partir del SDL.
 * Los "mappers" indican que los resolvers devuelven entidades de TypeORM,
 * por lo que los campos relacionales se resuelven con resolvers de campo.
 */
const config: CodegenConfig = {
  schema: './src/graphql/typeDefs.ts',
  generates: {
    './src/graphql/generated/types.ts': {
      plugins: [
        { add: { content: '/* Archivo generado por graphql-codegen (npm run codegen). No editar a mano. */' } },
        'typescript',
        'typescript-resolvers',
      ],
      config: {
        contextType: '../context#GraphQLContext',
        useIndexSignature: true,
        enumsAsTypes: false,
        enumValues: {
          Role: '../../database/entities#Role',
          ProjectStatus: '../../database/entities#ProjectStatus',
          TaskStatus: '../../database/entities#TaskStatus',
          TaskPriority: '../../database/entities#TaskPriority',
          Gender: '../../database/entities#Gender',
          ReactionType: '../../database/entities#ReactionType',
        },
        mappers: {
          User: '../../database/entities#User as UserEntity',
          Project: '../../database/entities#Project as ProjectEntity',
          Task: '../../database/entities#Task as TaskEntity',
          Comment: '../../database/entities#Comment as CommentEntity',
          Reaction: '../../database/entities#Reaction as ReactionEntity',
          Student: '../../database/entities#Student as StudentEntity',
          Grade: '../../database/entities#Grade as GradeEntity',
        },
        scalars: {
          DateTime: { input: 'Date', output: 'Date | string' },
          ID: { input: 'string', output: 'string' },
        },
        inputMaybeValue: 'T | null | undefined',
      },
    },
  },
};

export default config;
