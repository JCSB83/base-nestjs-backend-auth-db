# Módulo Auth DB

Documentación del código de `src/modules/auth-db`, revisada el **8 de diciembre de 2026**.

El módulo autentica usuarios mediante credenciales almacenadas en PostgreSQL, emite JWT de acceso y renovación y mantiene sesiones revocables en base de datos. También consulta perfiles y permisos asociados al sistema configurado, permite cerrar sesiones y elimina registros expirados mediante tareas programadas.

La autenticación combina JWT y estado persistido: una firma válida no basta para acceder a una ruta protegida; también deben existir la sesión y el usuario activo. El módulo no expone endpoints de registro, recuperación de contraseña ni administración de usuarios, sistemas o perfiles.

## Arquitectura

```text
src/modules/auth-db/
├── application/
│   ├── dto/                     # Transformación del usuario de salida
│   └── use-cases/               # Flujos de autenticación y sesiones
├── domain/
│   ├── models/                  # Contratos IUser, IProfile, ISystem, ISession e IRefreshToken
│   └── repositories/            # Interfaces de persistencia
├── infrastructure/
│   ├── decorators/              # Metadatos de permisos
│   ├── guards/                  # Autenticación JWT y autorización por permisos
│   ├── persistence/typeorm/
│   │   ├── entities/            # Mapeo de tablas
│   │   ├── enums/               # Códigos de permisos
│   │   ├── migrations/          # Esquema y datos iniciales
│   │   └── repositories/        # Consultas, mapeos y transacciones
│   └── utils/                   # Hash de contraseña y generación de JTI
├── jobs/                        # Limpieza periódica
├── presentation/
│   ├── controllers/             # API HTTP
│   └── dto/                     # Validación de entrada y tokens de salida
├── auth-db.config.ts            # Getters y validación Joi
├── auth-db.config.module.ts     # Proveedor AuthDbConfig
├── auth-db.constants.ts         # Nombre de conexión
└── auth-db.module.ts            # Registro e inyección de dependencias
```

```mermaid
flowchart LR
    HTTP[Solicitud HTTP] --> Guard[JwtAuthGuard en rutas protegidas]
    Guard --> Validate[ValidateTokenUseCase]
    HTTP --> Controller[Controladores]
    Guard --> Controller
    Controller --> Cases[Casos de uso]
    Cases --> Contracts[Contratos de repositorio]
    Validate --> Contracts
    Contracts --> ORM[Repositorios TypeORM]
    ORM --> DB[(PostgreSQL)]
    Cases --> JWT[JwtService]
    Jobs[Jobs cada minuto] --> Cases
```

Los controladores delegan en casos de uso; estos reciben contratos de dominio y servicios como `JwtService`. Los repositorios convierten entidades en modelos de dominio y encapsulan la persistencia. Los tokens de inyección están declarados actualmente en los archivos de repositorios concretos, por lo que la capa de aplicación también importa esos archivos de infraestructura.

### Registro del módulo

[AuthDbModule](../src/modules/auth-db/auth-db.module.ts) importa `AuthDbConfigModule`, `ScheduleModule.forRoot()`, `PassportModule`, `JwtModule.registerAsync()` y TypeORM. La conexión PostgreSQL se llama **`auth_database`**, definida por `AUTH_CONNECTION_NAME`.

| Token                     | Implementación           | Responsabilidad                                              |
| ------------------------- | ------------------------ | ------------------------------------------------------------ |
| `SYSTEM_REPOSITORY`       | `SystemRepository`       | Buscar el sistema por nombre y mapearlo a `ISystem`          |
| `USER_REPOSITORY`         | `UserRepository`         | Consultar credenciales, usuarios, perfiles y permisos        |
| `SESSION_REPOSITORY`      | `SessionRepository`      | Consultar sesiones y coordinar altas y bajas transaccionales |
| `REFRESHTOKEN_REPOSITORY` | `RefreshTokenRepository` | Consultar, crear y eliminar registros de renovación          |

También registra `OptionRepository` y `RefreshTokenRepository` como proveedores concretos. `TypeOrmRepository` conserva el `DataSource` y expone `getDataSource()`.

Las entidades y migraciones se descubren con los patrones `*.entity{.ts,.js}` y `*.migration{.ts,.js}` relativos al módulo. Además se configura `autoLoadEntities: true` y se registran entidades mediante `forFeature()`.

El módulo exporta **`JwtAuthGuard` y `ValidateTokenUseCase`**. Aunque importa Passport, el guard implementa `CanActivate` directamente; no utiliza una estrategia Passport JWT dentro de este módulo.

## Configuración

[AuthDbConfig](../src/modules/auth-db/auth-db.config.ts) obtiene los valores de `ConfigService.getOrThrow()`. Todas las siguientes variables son obligatorias en `authDbConfigSchema`. [AppConfigModule](../src/app.config.module.ts) combina este esquema con el de la aplicación y valida el entorno al arrancar.

| Variable                         | Tipo validado   | Uso                                                            |
| -------------------------------- | --------------- | -------------------------------------------------------------- |
| `AUTH_DATABASE_HOST`             | String          | Host PostgreSQL                                                |
| `AUTH_DATABASE_PORT`             | Número          | Puerto PostgreSQL                                              |
| `AUTH_DATABASE_USERNAME`         | String          | Usuario de conexión                                            |
| `AUTH_DATABASE_PASSWORD`         | String          | Contraseña de conexión                                         |
| `AUTH_DATABASE_NAME`             | String          | Nombre de base de datos                                        |
| `AUTH_DATABASE_SYNCRONIZE`       | Booleano        | Opción `synchronize` de TypeORM; conservar esta grafía         |
| `AUTH_DATABASE_LOGGING`          | Booleano        | Logging de TypeORM                                             |
| `AUTH_DATABASE_MIGRATIONSRUN`    | Booleano        | Ejecución de migraciones pendientes al inicializar la conexión |
| `AUTH_DATABASE_MAXEXECUTIONTIME` | Número          | `maxQueryExecutionTime`, en milisegundos                       |
| `AUTH_SYSTEM_NAME`               | String          | Nombre del sistema utilizado por login, refresh y validación   |
| `JWT_SECRET`                     | String          | Secreto del JWT de acceso                                      |
| `JWT_EXPIRESIN`                  | Entero positivo | Vigencia del JWT de acceso, en segundos                        |
| `JWT_REFRESH_SECRET`             | String          | Secreto del JWT de renovación                                  |
| `JWT_REFRESH_EXPIRESIN`          | Entero positivo | Vigencia del JWT de renovación, en segundos                    |

Ejemplo orientativo; los secretos son marcadores que deben reemplazarse:

```dotenv
AUTH_DATABASE_HOST=localhost
AUTH_DATABASE_PORT=5432
AUTH_DATABASE_USERNAME=auth_app
AUTH_DATABASE_PASSWORD=REEMPLAZAR_PASSWORD_DB
AUTH_DATABASE_NAME=auth
AUTH_DATABASE_SYNCRONIZE=false
AUTH_DATABASE_LOGGING=false
AUTH_DATABASE_MIGRATIONSRUN=true
AUTH_DATABASE_MAXEXECUTIONTIME=1000
AUTH_SYSTEM_NAME=base
JWT_SECRET=REEMPLAZAR_SECRETO_ACCESO
JWT_EXPIRESIN=900
JWT_REFRESH_SECRET=REEMPLAZAR_SECRETO_RENOVACION
JWT_REFRESH_EXPIRESIN=604800
```

El nombre vigente es `AUTH_SYSTEM_NAME`, consumido mediante `AuthDbConfig.systemName`. `AUTH_SYSTEM` no sustituye esta variable. El esquema no exige que ambos secretos sean diferentes ni que el refresh dure más que el access token; esas relaciones deben definirse en la configuración del despliegue.

## API HTTP

Todas las rutas utilizan el prefijo **`/api/v1/auth`** y la etiqueta Swagger `Auth`. La aplicación publica Swagger en `/swagger`.

| Método | Ruta                   | Autenticación            | Entrada                      | Respuesta exitosa                 |
| ------ | ---------------------- | ------------------------ | ---------------------------- | --------------------------------- |
| POST   | `/login`               | Pública                  | JSON con `email`, `password` | 200, tokens                       |
| POST   | `/refresh`             | Refresh token en el body | JSON con `token`             | 200, nuevo par de tokens          |
| GET    | `/me`                  | Bearer access token      | Sin body                     | 200, usuario, perfiles y permisos |
| GET    | `/sessions`            | Bearer access token      | Sin body                     | 200, sesiones del usuario         |
| DELETE | `/sessions/:sessionId` | Bearer access token      | Identificador de sesión      | 204, sin body                     |
| POST   | `/logout`              | Bearer access token      | Sin body                     | 204, sin body                     |
| POST   | `/logout-all`          | Bearer access token      | Sin body                     | 204, sin body                     |

Las rutas protegidas usan `Authorization: Bearer <accessToken>`. `refresh` no exige ese encabezado: verifica el token recibido en su cuerpo.

### Validación de entrada

El `ValidationPipe` global de [main.ts](../src/main.ts) activa `whitelist`, `forbidNonWhitelisted` y `transform`.

- `LoginDto.email`: string definido, no vacío, máximo 320 caracteres. No incluye `IsEmail`, normalización ni conversión a minúsculas.
- `LoginDto.password`: string definido, no vacío, máximo 64 caracteres.
- `RefreshTokenDto.token`: string no vacío; la validación criptográfica se realiza en el caso de uso.
- `sessionId`: se recibe como string. La anotación Swagger de UUID no implica validación en ejecución; no hay `ParseUUIDPipe` en ese parámetro.

### Formato de respuesta

Login y renovación devuelven un `ResponseDto<AccessDto>`:

```json
{
  "statusCode": 200,
  "logId": "12345678",
  "message": "login successful",
  "data": {
    "accessToken": "<JWT de acceso>",
    "refreshToken": "<JWT de renovación>"
  }
}
```

En renovación, el mensaje es `refresh token successful`. `/me` devuelve `Info found` y `/sessions` devuelve `<cantidad> sessions found`.

El usuario contiene `userId`, `displayName`, `firstName`, `lastName`, `email`, `phone`, `isActive`, campos de auditoría (`createdAt`, `createdBy`, `updatedAt`, `updatedBy`), `profiles` y `permissions`. Cada perfil incluye su identificador, nombre, descripción, estado, auditoría, `isInternal`, `protected` y `systemId`. Los campos opcionales con valor `undefined` se omiten al serializar JSON.

Cada sesión contiene `sessionId`, `userId`, `jti` y `expiresAt`. Las fechas se serializan como strings ISO. La consulta lista registros por `userId`, sin filtro de expiración ni orden explícito; puede incluir sesiones expiradas aún pendientes de limpieza.

### Ejemplos con curl

```sh
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"usuario@example.com","password":"<contraseña>"}'

curl http://localhost:3000/api/v1/auth/me \
  -H 'Authorization: Bearer <accessToken>'

curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"token":"<refreshToken>"}'

curl -X POST http://localhost:3000/api/v1/auth/logout \
  -H 'Authorization: Bearer <accessToken>'
```

El puerto debe coincidir con `PORT`. Los ejemplos usan sintaxis de shell POSIX; en PowerShell puede utilizarse `curl.exe` adaptando comillas y continuaciones de línea.

## Flujos y casos de uso

### Inicio de sesión

[LoginUseCase](../src/modules/auth-db/application/use-cases/login.use-case.ts):

1. Busca el sistema indicado por `AUTH_SYSTEM_NAME` y exige que exista y esté activo.
2. Consulta al usuario por email y hash de contraseña, con filtros de perfiles activos del sistema y opciones activas.
3. Exige que el usuario exista y esté activo.
4. Genera un `jti` mediante `randomUUID()`.
5. Firma access y refresh tokens con el mismo payload de negocio: `{ displayName, sub: userId, jti }`, usando secretos y vigencias separados.
6. Obtiene `exp` de cada token y convierte segundos a `Date` para la persistencia.
7. Guarda sesión y refresh token dentro de una transacción y devuelve ambos JWT.

Los JWT no contienen perfiles, permisos ni `systemId`. La base de datos guarda identificadores y vencimientos; no almacena el texto completo del JWT. Un nuevo login crea otra sesión, sin eliminar las anteriores.

### Validación de acceso

[ValidateTokenUseCase](../src/modules/auth-db/application/use-cases/validateToken.use-case.ts) verifica el access token con `JWT_SECRET`, consulta el sistema activo, busca la sesión por `jti` y carga el usuario activo mediante `sub`, con sus perfiles y opciones filtrados por sistema.

Si no hay sesión, devuelve `undefined`. Si existe sesión pero no encuentra usuario activo, devuelve `{ user: undefined, session }`; `JwtAuthGuard` rechaza ambos resultados. El guard adjunta `logId`, `user`, `userId` y `sessionId` al request cuando la validación tiene éxito.

La consulta de sesión no compara `expiresAt` con la hora actual: la vigencia del token se comprueba mediante la verificación JWT. Los permisos se obtienen de la base de datos en cada validación, no de claims almacenados al hacer login.

### Renovación

[RefreshTokenUseCase](../src/modules/auth-db/application/use-cases/refreshToken.use-case.ts):

1. Verifica el JWT recibido con `JWT_REFRESH_SECRET` y obtiene su `jti`.
2. Comprueba que el sistema configurado exista y esté activo.
3. Busca el registro de refresh token por `jti` y obtiene su `userId`.
4. Consulta al usuario y exige que esté activo.
5. Genera un nuevo `jti` y un nuevo par de JWT.
6. Dentro de una transacción, elimina sesión y refresh anteriores por `jti`, y crea los nuevos registros.

El cliente debe reemplazar ambos tokens tras la renovación. El access token anterior deja de ser aceptado cuando se elimina su sesión. La renovación no requiere que la sesión de acceso anterior siga existiendo; puede funcionar después de que expire el access token mientras el refresh sea válido y esté registrado. La consulta previa del refresh ocurre fuera de la transacción; no hay un bloqueo explícito que garantice consumo único ante renovaciones concurrentes.

### Consulta, cierre y revocación

| Caso de uso                         | Comportamiento                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `GetUsertUseCase`                   | Convierte `req.user` en `UserDto` mediante `plainToInstance`; se conserva el nombre actual de la clase |
| `GetSessionsUseCase`                | Obtiene las sesiones por identificador de usuario                                                      |
| `LogoutUseCase`                     | Obtiene la sesión actual y elimina sesión y refresh asociados a su `jti`                               |
| `LogoutAllUseCase`                  | Obtiene la sesión actual, extrae el usuario y elimina sus sesiones y refresh tokens                    |
| `RevokeSessionUseCase`              | Elimina la sesión indicada por `sessionId` y su refresh token; si no existe, termina sin error         |
| `DeleteExpiredSessionsUseCase`      | Delega la eliminación de sesiones expiradas                                                            |
| `DeleteExpiredRefreshTokensUseCase` | Delega la eliminación de refresh tokens expirados                                                      |

`SessionRepository` coordina las escrituras relacionadas con el mismo `EntityManager` transaccional. En `logout-all`, las listas de sesiones y refresh tokens se consultan antes de iniciar la transacción de borrado. Las sesiones no almacenan `systemId`: el cierre global opera por usuario, sin distinguir sistemas.

## Persistencia y migraciones

| Tabla                         | Entidad               | Contenido principal                                          |
| ----------------------------- | --------------------- | ------------------------------------------------------------ |
| `auth_mae_system`             | `SystemEntity`        | Sistema, nombre único, estado y auditoría                    |
| `auth_mae_profile`            | `ProfileEntity`       | Perfil asociado a un sistema, nombre único y estado          |
| `auth_sys_option`             | `OptionEntity`        | Código de permiso, identificador numérico y sistema          |
| `auth_rel_profile_option`     | `ProfileOptionEntity` | Relación de perfiles y opciones, clave primaria compuesta    |
| `auth_mae_user`               | `UserEntity`          | Usuario, email único, hash de contraseña, estado y auditoría |
| `auth_rel_user_profile`       | `UserProfileEntity`   | Relación de usuarios y perfiles, clave primaria compuesta    |
| `auth_trn_user_session`       | `SessionEntity`       | Usuario, JTI y expiración del access token                   |
| `auth_trn_user_refresh_token` | `RefreshTokenEntity`  | Usuario, JTI y expiración del refresh token                  |

Un usuario puede tener varios perfiles y cada perfil varias opciones. Los perfiles y opciones pertenecen a un sistema. `UserRepository` construye `permissions` concatenando los códigos de las opciones de los perfiles cargados, sin eliminar duplicados. El mapeo del usuario omite el password; la columna de entidad también utiliza `select: false`.

Las migraciones `1763596800001` a `1763596800008` crean, en ese orden, sistema, perfil, opción, relación perfil-opción, usuario, relación usuario-perfil, sesión y refresh token. Las claves foráneas de sesión y refresh hacia usuario tienen `ON DELETE CASCADE`.

[La migración `1763596800009`](../src/modules/auth-db/infrastructure/persistence/typeorm/migrations/1763596800009-insertDataTable.migration.ts) inserta:

- El sistema `base` activo y protegido.
- Quince permisos: `SYSTEM_*`, `USER_*` y `PROFILE_*`, con operaciones `CREATE`, `READ`, `UPDATE`, `DELETE` y `SEARCH`.
- El perfil `admin`, interno y activo, vinculado a los quince permisos.
- El usuario `admin@base.com`, con contraseña inicial **`password123`**, y su relación con el perfil.

Estas credenciales están fijadas en el código de inicialización y deben reemplazarse antes de exponer un entorno. El módulo no proporciona un endpoint para cambiarlas. La utilidad actual calcula SHA-256 sin salt mediante Web Crypto; no aplica un algoritmo de derivación de contraseña con factor de trabajo.

La ejecución automática depende de `AUTH_DATABASE_MIGRATIONSRUN`. `package.json` no define comandos específicos de CLI para ejecutar o revertir migraciones manualmente. No debe confundirse la opción `synchronize` con la ejecución de migraciones.

## Autorización por permisos e integración

[Permissions](../src/modules/auth-db/infrastructure/decorators/permissions.decorator.ts) añade metadatos que [PermissionsGuard](../src/modules/auth-db/infrastructure/guards/permissions.guard.ts) consulta primero en el método y luego en la clase mediante `getAllAndOverride()`.

- Sin permisos requeridos, permite la solicitud.
- Con permisos requeridos y sin usuario, devuelve `false`.
- Exige **todos** los permisos declarados mediante `every()`.
- Si falta alguno, lanza `ForbiddenException` con estado 403 y mensaje `You do not have permission to perform this operation`.

Los controladores actuales de autenticación usan `JwtAuthGuard`, pero no aplican `PermissionsGuard` ni `@Permissions`. El decorador por sí solo no protege una ruta.

Para proteger un controlador de otro módulo, ese módulo debe importar `AuthDbModule` y aplicar `@UseGuards(JwtAuthGuard)`. Para añadir autorización, puede registrar `PermissionsGuard` entre sus proveedores y usar ambos guards en ese orden:

```ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth-db/infrastructure/guards/jwt.authguard';
import { PermissionsGuard } from '@/modules/auth-db/infrastructure/guards/permissions.guard';
import { Permissions } from '@/modules/auth-db/infrastructure/decorators/permissions.decorator';
import { OptionCode } from '@/modules/auth-db/infrastructure/persistence/typeorm/enums/optionCode.enum';

@Controller('example')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ExampleController {
  @Get()
  @Permissions(OptionCode.USER_READ)
  read() {
    return { allowed: true };
  }
}
```

`PermissionsGuard` no se exporta desde `AuthDbModule`; debe resolverse en el módulo consumidor. El ejemplo ilustra cómo usar los componentes existentes, no una ruta incluida en la aplicación.

## Errores y trazabilidad

Los repositorios envuelven fallos de persistencia en `RepositoryError`. La mayoría de los casos de uso conserva `UseCaseError` y convierte errores inesperados en `UseCaseError('Internal server error', ErrorLevel.Unknown, ...)`.

| Origen                                                               | Traducción HTTP actual                 |
| -------------------------------------------------------------------- | -------------------------------------- |
| Validación del DTO                                                   | 400 mediante el pipe global de NestJS  |
| Login o refresh con `UseCaseError` de validación                     | 400 mediante `CommonController`        |
| Login o refresh con error desconocido                                | 500 mediante `CommonController`        |
| Header ausente, formato Bearer incorrecto o token vacío              | 401 desde `JwtAuthGuard`               |
| `UseCaseError` recibido por `JwtAuthGuard`, incluso de nivel Unknown | 401 con `error: UNAUTHORIZED`          |
| Error inesperado no envuelto recibido por el guard                   | 500 con `error: INTERNAL_SERVER_ERROR` |
| Fallos en logout, logout-all, listado o revocación de sesiones       | 500 con `error: INTERNAL_SERVER_ERROR` |
| Permisos insuficientes al aplicar `PermissionsGuard`                 | 403                                    |

No todos los errores tienen el mismo cuerpo: el pipe y los errores iniciales de encabezado usan las respuestas estándar de NestJS. Los errores de `CommonController` incluyen `statusCode`, `logId`, `message` y `error`. Su fallback para errores que no son `UseCaseError` utiliza el mensaje fijo `login failed`, incluso cuando se llama desde otro endpoint.

El guard genera el `logId` de las solicitudes autenticadas. Para las públicas, el interceptor global lo asigna si falta. Login, refresh, `/me` y listado de sesiones establecen `req.logData = false` al completar correctamente, evitando que ese interceptor registre el cuerpo de respuesta. Los mensajes operativos y errores siguen registrándose.

## Limpieza programada

`DeleteExpiredSessionsCron` y `DeleteExpiredRefreshTokensCron` se ejecutan cada minuto con `waitForCompletion: true`. Cada ejecución genera un `logId`, llama a su caso de uso y captura los errores para registrarlos.

Ambos repositorios eliminan filas con `expires_at <= now()`, usando la hora de PostgreSQL. Los trabajos son independientes: limpiar una sesión expirada no elimina automáticamente su refresh token vigente. No se implementa coordinación distribuida entre réplicas; la opción de espera corresponde a cada tarea registrada en la instancia.

## Limitaciones observables

Estas observaciones describen el código revisado y deben considerarse al integrar el módulo:

1. **Propiedad de la sesión al revocar:** `DELETE /sessions/:sessionId` autentica al solicitante, pero el caso de uso recibe solo `sessionId` y `logId`; no comprueba que la sesión pertenezca a `req.userId` ni exige un permiso administrativo.
2. **Alcance por sistema en refresh:** `getUserByUserId()` recibe `systemId`, pero no lo usa en su consulta ni carga perfiles. Renovar verifica el sistema activo y el usuario activo, pero no su pertenencia a ese sistema.
3. **Clasificación de errores:** `ValidateTokenUseCase` envuelve los errores de sistema inexistente/inactivo como Unknown. `RefreshTokenUseCase` también trata los errores de verificación JWT como Unknown, por lo que un refresh inválido o expirado termina en 500 en lugar de una clasificación específica de credenciales.
4. **Transformación de `/me`:** `plainToInstance(UserDto, user)` no usa `excludeExtraneousValues`; no constituye un filtro de propiedades sensibles. El mapeo del repositorio omite el password, pero una entrada distinta al caso de uso puede conservar campos adicionales. Además, `MeController` ejecuta el caso de uso antes de su `try`, por lo que esos errores no pasan por `getHttpException()`.
5. **Reversión de datos iniciales:** el `down()` de la migración de siembra no elimina `UserProfile` antes de usuario y perfil. Las claves foráneas de esa relación no tienen cascada; la reversión puede fallar por integridad referencial.
6. **Concurrencia:** la consulta del refresh previa a la rotación y las consultas de logout-all se hacen fuera de la transacción de escritura. No debe asumirse exclusión mutua entre renovaciones o entre creación y cierre global de sesiones.

## Pruebas y mantenimiento

Las pruebas Jest están junto al archivo original como `*.spec.ts`. Cubren casos de uso, guards, controladores, repositorios, utilidades, tareas programadas, configuración y migraciones con dependencias simuladas.

```sh
# Solo las pruebas del módulo
pnpm test --runInBand --testPathPatterns=src/modules/auth-db

# Suite completa y cobertura global
pnpm test --runInBand
pnpm test:cov --runInBand
```

En PowerShell, si la política de ejecución bloquea `pnpm.ps1`, los mismos scripts pueden ejecutarse con `pnpm.cmd`. Los umbrales globales de [Jest](../jest.config.ts) son 80% de sentencias, ramas, funciones y líneas. Ejecutar cobertura solo de este módulo no equivale a comprobar los umbrales globales del proyecto.

Las pruebas de repositorios y migraciones no conectan a PostgreSQL. Verifican consultas y llamadas esperadas, pero no demuestran rollback real, integridad referencial ni comportamiento concurrente; esos aspectos requieren pruebas de integración independientes.
