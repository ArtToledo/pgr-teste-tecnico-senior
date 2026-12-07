module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'scaffold',
        'domain',
        'reunioes',
        'indicadores',
        'ocorrencias',
        'http',
        'db',
        'metrics',
        'paridade',
        'benchmark',
        'web',
        'docker',
        'docs',
        'test',
        'ci',
        'deps',
      ],
    ],
    'subject-case': [0],
    'header-max-length': [2, 'always', 100],
  },
};
