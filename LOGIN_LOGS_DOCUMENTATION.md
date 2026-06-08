# Documentación de Logs - Proceso de Login

Se han agregado logs detallados en el proceso de login para rastrear el consumo de recursos. Los logs están organizados por módulos y muestran duración, uso de memoria y estado en cada paso.

## Flujo de Logs

### 1. **[LOGIN] - src/app/login.tsx**

Logs en el componente de login (handleLogin):

- **Inicio de handleLogin**
  ```
  [LOGIN] Iniciando handleLogin
  - timestamp: hora actual
  - email: correo ingresado
  - memoryBefore: memoria usada antes
  ```

- **Validación de formulario**
  ```
  [LOGIN] Validando formulario
  [LOGIN] Validación de formulario fallida (si hay errores)
  [LOGIN] Formulario validado exitosamente
  ```

- **Llamada a loginUser**
  ```
  [LOGIN] Llamando a loginUser en api.ts
  [LOGIN] loginUser retornó
  - duration: tiempo en ms
  - userId: ID del usuario
  - hasToken: si hay token
  ```

- **Guardado de token**
  ```
  [LOGIN] Guardando token
  [LOGIN] Token guardado
  - duration: tiempo en ms
  ```

- **Guardado de datos del usuario**
  ```
  [LOGIN] Guardando datos del usuario
  [LOGIN] Datos del usuario guardados
  - duration: tiempo en ms
  - userId: ID del usuario
  ```

- **Navegación**
  ```
  [LOGIN] Navegando a pantalla principal
  [LOGIN] Router.replace ejecutado
  - duration: tiempo en ms
  ```

- **Finalización exitosa**
  ```
  [LOGIN] handleLogin completado exitosamente
  - totalDuration: duración total en ms
  - memoryAfter: memoria usada después
  ```

- **Manejo de errores**
  ```
  [LOGIN] Error en handleLogin:
  - timestamp: hora del error
  - message: mensaje de error
  - status: código de estado HTTP
  - errors: detalles del error
  - stack: stack trace
  ```

---

### 2. **[API] - src/services/api.ts**

Logs en la función loginUser:

- **Inicio de loginUser**
  ```
  [API] Iniciando loginUser
  - timestamp: hora actual
  - email: correo ingresado
  - memoryBefore: memoria usada antes
  ```

- **Inicio del fetch**
  ```
  [API] Iniciando fetch al endpoint /login
  ```

- **Fetch completado**
  ```
  [API] Fetch completado
  - status: código de estado HTTP
  - fetchDuration: tiempo en ms
  ```

- **Response parseada**
  ```
  [API] Response parseada
  - parseDuration: tiempo en ms
  - hasUser: si contiene datos del usuario
  - hasToken: si contiene token
  ```

- **Error en login (si aplica)**
  ```
  [API] Error en login:
  - status: código de estado HTTP
  - message: mensaje de error
  ```

- **Finalización exitosa**
  ```
  [API] loginUser completado exitosamente
  - totalDuration: duración total en ms
  - memoryAfter: memoria usada después
  ```

---

### 3. **[STORAGE] - src/utils/storage.ts**

Logs en las funciones de almacenamiento:

- **setToken** (Guardando token)
  ```
  [STORAGE] Guardando token
  - timestamp: hora actual
  - tokenLength: longitud del token
  - memoryBefore: memoria usada antes
  
  [STORAGE] Token guardado exitosamente
  - duration: tiempo en ms
  - memoryAfter: memoria usada después
  ```

- **getToken** (Obteniendo token)
  ```
  [STORAGE] Obteniendo token
  - timestamp: hora actual
  - tokenExists: si el token existe
  
  [STORAGE] Token obtenido
  - hasToken: si hay token
  ```

- **removeToken** (Removiendo token)
  ```
  [STORAGE] Removiendo token
  [STORAGE] Token removido
  ```

- **setUser** (Guardando datos del usuario)
  ```
  [STORAGE] Guardando datos del usuario
  - timestamp: hora actual
  - userId: ID del usuario
  - email: email del usuario
  - dataSize: tamaño en bytes de los datos
  - memoryBefore: memoria usada antes
  
  [STORAGE] Datos del usuario guardados exitosamente
  - duration: tiempo en ms
  - userId: ID del usuario
  - memoryAfter: memoria usada después
  ```

- **getUser** (Obteniendo datos del usuario)
  ```
  [STORAGE] Obteniendo datos del usuario
  - timestamp: hora actual
  - userExists: si el usuario existe
  
  [STORAGE] Datos del usuario obtenidos
  - hasUser: si hay datos del usuario
  - userId: ID del usuario
  ```

- **removeUser** (Removiendo datos del usuario)
  ```
  [STORAGE] Removiendo datos del usuario
  [STORAGE] Datos del usuario removidos
  ```

- **logout**
  ```
  [STORAGE] Ejecutando logout
  [STORAGE] Logout completado
  ```

- **isAuthenticated** (Verificando autenticación)
  ```
  [STORAGE] Verificando autenticación
  [STORAGE] Estado de autenticación:
  - isAuthenticated: true/false
  ```

---

## Cómo ver los Logs

### En Desarrollo (React Native/Expo)

1. **Emulador/Dispositivo con Expo:**
   - Abre la consola del emulador/dispositivo
   - Los logs aparecerán en tiempo real

2. **Con React Native CLI:**
   ```bash
   npm start
   # Los logs aparecerán en la terminal
   ```

3. **Con Expo Go:**
   - Abre Expo Go en tu teléfono
   - Ejecuta tu proyecto
   - Los logs aparecerán en la terminal donde ejecutaste `npx expo start`

### En Debugger

1. Presiona `Ctrl+M` (Android) o `Cmd+D` (iOS)
2. Selecciona "Debug Remote JS"
3. Abre las DevTools del navegador (F12)
4. Ve a la pestaña "Console"

---

## Análisis de Rendimiento

Con estos logs puedes identificar:

1. **Cuello de botella en validación:** Compara duración de `[LOGIN] Validando formulario`
2. **Latencia de red:** Ve `[API] fetchDuration`
3. **Parsing de JSON:** Ve `[API] parseDuration`
4. **Operaciones de almacenamiento:** Ve duraciones en `[STORAGE]`
5. **Consumo de memoria:** Compara `memoryBefore` y `memoryAfter`
6. **Tiempo total:** Ve `totalDuration` en `[LOGIN] handleLogin completado exitosamente`

---

## Ejemplo de Salida en Consola

```
[LOGIN] Iniciando handleLogin {
  timestamp: '2024-06-04T15:30:45.123Z',
  email: 'user@example.com',
  memoryBefore: 5242880
}
[LOGIN] Validando formulario
[LOGIN] Formulario validado exitosamente
[LOGIN] Llamando a loginUser en api.ts
[API] Iniciando loginUser {
  timestamp: '2024-06-04T15:30:45.124Z',
  email: 'user@example.com',
  memoryBefore: 5242880
}
[API] Iniciando fetch al endpoint /login
[API] Fetch completado { status: 200, fetchDuration: '245.30ms' }
[API] Response parseada { parseDuration: '12.50ms', hasUser: true, hasToken: true }
[API] loginUser completado exitosamente {
  totalDuration: '268.20ms',
  memoryAfter: 5500000
}
[LOGIN] loginUser retornó {
  duration: '268.20ms',
  userId: 123,
  hasToken: true
}
[LOGIN] Guardando token
[STORAGE] Guardando token {
  timestamp: '2024-06-04T15:30:45.400Z',
  tokenLength: 256,
  memoryBefore: 5500000
}
[STORAGE] Token guardado exitosamente { duration: '0.20ms', memoryAfter: 5500256 }
[LOGIN] Token guardado { duration: '0.50ms' }
[LOGIN] Guardando datos del usuario
[STORAGE] Guardando datos del usuario {
  timestamp: '2024-06-04T15:30:45.401Z',
  userId: 123,
  email: 'user@example.com',
  dataSize: 85,
  memoryBefore: 5500256
}
[STORAGE] Datos del usuario guardados exitosamente {
  duration: '0.15ms',
  userId: 123,
  memoryAfter: 5500341
}
[LOGIN] Datos del usuario guardados { duration: '0.30ms', userId: 123 }
[LOGIN] Navegando a pantalla principal
[LOGIN] Router.replace ejecutado { duration: '1.20ms' }
[LOGIN] handleLogin completado exitosamente {
  totalDuration: '390.50ms',
  memoryAfter: 5500341
}
```

---

## Próximos Pasos para Optimización

1. Si `[API] fetchDuration` es muy alto: Revisa la latencia de red o el servidor
2. Si el `totalDuration` es alto: Identifica qué paso toma más tiempo
3. Si hay saltos en memoria: Busca memory leaks
4. Si logs de error: Revisa la conectividad y validación del servidor
