import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

const DRIVERS = {
  group: ['@prisma/*', 'prisma', 'pg', 'fastify', '@fastify/*', '@/generated', '@/generated/**'],
  message:
    'Driver e assunto de `infrastructure/`. Aqui a conversa e com a porta; quem conhece o driver e o adaptador que a implementa.',
};

const FRAMEWORK = {
  group: ['@nestjs/*', 'joi', 'rxjs', 'rxjs/*'],
  message:
    'O dominio nao conhece framework. Se a regra depende de um, ela e de aplicacao ou de infraestrutura.',
};

const INFRAESTRUTURA = {
  group: [
    '**/infrastructure',
    '**/infrastructure/**',
    '@/shared/prisma',
    '@/shared/prisma/**',
    '@/shared/http',
    '@/shared/http/**',
    '@/shared/exceptions',
    '@/shared/exceptions/**',
    '@/shared/health',
    '@/shared/health/**',
    '@/shared/metrics',
    '@/shared/metrics/**',
    '@/config',
    '@/config/**',
    '@/scripts/**',
  ],
  message:
    'A dependencia aponta sempre para dentro: infraestrutura e implementacao de porta, nao dependencia de quem esta mais no centro.',
};

const APLICACAO = {
  group: ['**/application', '**/application/**', '@/shared/application', '@/shared/application/**'],
  message: 'O dominio nao enxerga a aplicacao: e a aplicacao que orquestra o dominio.',
};

const restringir = (...grupos) => ['error', { patterns: grupos }];

export default defineConfig(
  { ignores: ['dist', 'coverage', 'node_modules', 'src/generated', '*.js', '*.mjs', '*.ts'] },
  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  prettier,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['test/**/*.ts'],
    rules: {
      '@typescript-eslint/unbound-method': 'off',
    },
  },
  {
    files: ['src/**/domain/**/*.ts', 'test/unit/**/domain/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': restringir(
        DRIVERS,
        FRAMEWORK,
        INFRAESTRUTURA,
        APLICACAO,
      ),
    },
  },
  {
    files: ['src/**/application/**/*.ts', 'test/unit/**/application/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': restringir(DRIVERS, INFRAESTRUTURA),
    },
  },
);
