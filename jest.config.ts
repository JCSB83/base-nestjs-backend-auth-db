import type { Config } from 'jest';

const config: Config = {
    moduleFileExtensions: [
        'js',
        'json',
        'ts'
    ],

    rootDir: '.',

    testRegex: '(src|test)/.*\\.spec\\.ts$',

    moduleNameMapper: {
        '^src/(.*)$': '<rootDir>/src/$1',
        '^@/(.*)$': '<rootDir>/src/$1',
        '^(\\.{1,2}/.*)\\.js$': '$1'
    },

    transformIgnorePatterns: [
        'node_modules/(?!(?:\\.pnpm/|@nestjs/config/|@nestjs/jwt/|es-toolkit/))'
    ],

    transform: {
        // Preserve ESM dependencies while keeping TypeScript tests in CommonJS.
        '^.+\\.js$': [
            'ts-jest',
            {
                tsconfig: 'tsconfig.spec.json',
                useESM: true
            }
        ],
        '^.+\\.ts$': [
            'ts-jest',
            {
                tsconfig: 'tsconfig.spec.json'
            }
        ]
    },

    collectCoverageFrom: [
        'src/**/*.ts',
        // Root module only wires imports and logs initialization.
        '!src/app.module.ts',
        '!src/**/*.d.ts',
        '!src/**/*.enum.ts',
        // Declarative contracts and persistence metadata have no business behavior.
        '!src/**/*.interface.ts',
        '!src/**/*.inteface.ts',
        '!src/**/*.entity.ts',
        '!src/**/*.constants.ts',
        '!src/modules/auth-db/application/dto/user.dto.ts',
        '!src/modules/auth-db/presentation/dto/access.dto.ts',
        '!src/modules/auth-db/auth-db.config.module.ts'
    ],

    coverageDirectory: 'coverage',

    testEnvironment: 'node',

    coverageThreshold: {
        global: {
            branches: 80,
            functions: 80,
            lines: 80,
            statements: 80
        }
    }
};

export default config;
