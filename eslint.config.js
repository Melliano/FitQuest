// @ts-check
// Lint rules that enforce docs/architecture.md. Section numbers refer to that guide.
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const boundaries = require('eslint-plugin-boundaries');

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    processor: angular.processInlineTemplates,
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      // §1 Folder structure
      'boundaries/elements': [
        { type: 'core', pattern: 'src/app/core' },
        { type: 'shared', pattern: 'src/app/shared' },
        { type: 'feature', pattern: 'src/app/features/*', capture: ['feature'] },
      ],
    },
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],

      // §5 Components
      // OnPush is Angular 22's default: forbid opting out (Eager) and the redundant explicit setting.
      '@angular-eslint/prefer-on-push-component-change-detection': [
        'error',
        { allowExplicitOnPush: false },
      ],
      '@angular-eslint/component-max-inline-declarations': [
        'error',
        { template: 0, styles: 0, animations: 0 },
      ],
      '@angular-eslint/no-host-metadata-property': 'off',
      '@angular-eslint/prefer-host-metadata-property': 'error',

      // §4 Signals
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/no-uncalled-signals': 'error',

      // §7 TypeScript
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      '@typescript-eslint/prefer-readonly': 'error',
      // §7.2 Type safety
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: false, requireDefaultForNonUnion: true },
      ],
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSEnumDeclaration',
          message: 'Use a union of string literals instead of an enum (§7).',
        },
        // §4.5 Signal names start with $ (inputs and models excepted: they're public API).
        {
          selector:
            'PropertyDefinition[value.callee.name=/^(signal|computed|linkedSignal|toSignal)$/][key.name!=/^\\$/]',
          message: 'Signal names start with $, e.g. $count (§4.5).',
        },
        {
          selector: 'PropertyDefinition[value.callee.property.name="asReadonly"][key.name!=/^\\$/]',
          message: 'Signal names start with $, e.g. $count (§4.5).',
        },
        {
          selector:
            'VariableDeclarator[init.callee.name=/^(signal|computed|linkedSignal|toSignal)$/][id.name!=/^\\$/]',
          message: 'Signal names start with $, e.g. $count (§4.5).',
        },
        {
          selector:
            'PropertyDefinition[value.callee.name=/^(input|model)$/][key.name=/^\\$/], PropertyDefinition[value.callee.object.name=/^(input|model)$/][key.name=/^\\$/]',
          message: 'Inputs and models are public API and keep plain names, without $ (§4.5).',
        },
      ],

      // §1 Dependency rules
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          policies: [
            {
              from: { element: { type: 'shared' } },
              disallow: { to: { element: { types: ['core', 'feature'] } } },
              message: 'shared/ must not import from core/ or features/ (§1).',
            },
            {
              from: { element: { type: 'core' } },
              disallow: { to: { element: { type: 'feature' } } },
              message: 'core/ must not import from features/ (§1).',
            },
            {
              from: { element: { type: 'feature' } },
              disallow: {
                to: {
                  element: {
                    type: 'feature',
                    captured: { feature: '!{{ from.element.captured.feature }}' },
                  },
                },
              },
              message:
                'A feature must not import from another feature; move shared code to shared/ or core/ (§1).',
            },
          ],
        },
      ],
    },
  },
  {
    // §7.1 API contracts (DTOs) stay in the data layer: UI code works with models and view models.
    files: [
      'src/app/**/ui/**/*.ts',
      'src/app/**/*.page.ts',
      'src/app/**/*.container.ts',
      'src/app/shared/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/core/api/generated/**', '@core/api/generated/**', '**/*.contracts'],
              message:
                'UI code must not use API contracts. Map them to a model or view model in the data layer (§7.1).',
            },
          ],
        },
      ],
    },
  },
  {
    // Test code: docs/testing.md. Stubs may use an empty inline template.
    files: ['**/*.spec.ts', '**/*.mock.ts', '**/*.stub.ts', 'src/testing/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      // Mock factories and setup() helpers rely on inferred return types (ReturnType<typeof …>).
      '@typescript-eslint/explicit-function-return-type': 'off',
      // Tests narrow DOM and fixture types (docs/testing.md); app code may not (§7.2).
      '@typescript-eslint/consistent-type-assertions': 'off',
      '@typescript-eslint/no-unsafe-type-assertion': 'off',
      '@angular-eslint/component-max-inline-declarations': [
        'error',
        { template: 1, styles: 0, animations: 0 },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      // §4 "No methods called from templates" can't be linted: signal reads are calls too.
      // It's checked in review (PR checklist).
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/use-track-by-function': 'off',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
  {
    ignores: ['dist/', 'android/', 'ios/', '.angular/', 'src/app/core/api/generated/'],
  },
]);
