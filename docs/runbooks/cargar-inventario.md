# Cargar el inventario desde un archivo

Para cargar muchos productos de una vez (F9-T01) se usa `scripts/importar-productos.ts`. Lee un archivo CSV y crea las categorías, los proveedores y los productos con las mismas funciones que usa la app, así que se aplican todas las reglas: nombres repetidos, precios, permisos. Toma unos 10 minutos.

> El archivo tiene datos reales del negocio: guárdalo solo en tu computadora. Nunca lo subas al repositorio, a un PR, a un chat ni a staging. Tampoco escribas la contraseña en ningún lado: el script la pide sin mostrarla.

Se corre **una sola vez, en producción (`inv-main`), al empezar la beta**. Para practicar, usa la base local (`pnpm db:start`), nunca staging.

## El archivo

Una fila por producto. Separado por comas o por punto y coma (Excel en español guarda con punto y coma), en UTF-8:

| Columna     | Obligatoria | Qué lleva                                                                      |
| ----------- | ----------- | ------------------------------------------------------------------------------ |
| `categoria` | Sí          | Nombre de la categoría (se crea si no existe)                                  |
| `prefijo`   | Sí          | 2 a 5 letras para el código (`CPH` → `CPH-001`). El mismo en toda la categoría |
| `nombre`    | Sí          | Nombre del producto. No se puede repetir en el archivo                         |
| `precio`    | Sí          | Precio de venta en colones, entero                                             |
| `cantidad`  | Sí          | Unidades que hay hoy (0 o más)                                                 |
| `proveedor` | No          | Quién le vende el producto al negocio (se crea si no existe)                   |
| `costo`     | No          | Costo por unidad en colones, entero. Vacío = sin costo                         |
| `minimo`    | No          | Stock mínimo para el aviso de «Stock bajo». Vacío = 0                          |

Las demás columnas (por ejemplo `fila_origen` o `nota`) se ignoran.

**Antes de cargar:** las cantidades deben ser las de hoy. Para la primera carga se usa el archivo del 26 oct tal cual, sin recontar (decisión del 18 dic 2026); lo que no cuadre se corrige después en **Editar producto → Unidades que contaste**.

## Pasos

Desde la carpeta del repositorio, en una terminal normal. Necesitas:

- la **URL** y la **clave pública** (`sb_publishable_…`) de `inv-main`: Supabase → `inv-main` → Project Settings → Data API y API Keys. Nunca la clave `secret`;
- el **correo de un Administrador** que ya exista en ese negocio (runbook `crear-usuario.md`).

### 1. Revisar el archivo (no se conecta a nada)

```bash
pnpm import:products "<ruta del archivo.csv>"
```

Muestra los totales (productos, unidades, valor a precio y a costo) y cada línea con problemas, con lo que hay que corregir. Corrige en el archivo y repite hasta que diga «El archivo está bien».

### 2. Ver qué cambiaría (no escribe nada)

```bash
pnpm import:products "<ruta del archivo.csv>" --url "<URL>" --clave "<clave pública>" --correo "<correo del Administrador>"
```

Pide la contraseña, muestra el nombre del negocio al que se conectó y dice qué categorías, proveedores y productos son nuevos.

- **✖** detiene todo: por ejemplo, una categoría que ya existe con otro prefijo, o una desactivada. Resuélvelo en Perfil → Negocio o en el archivo.
- **⚠** avisa que un producto ya existe con ese nombre y no se cargará.

**Revisa que el negocio sea el correcto** antes de seguir.

### 3. Cargar

El mismo comando del paso 2 con `--aplicar` al final. Pide escribir `CARGAR` para seguir.

Al terminar dice cuántos se crearon, cuántos ya estaban, cuántos se saltaron y cuántos tuvieron error, y los totales que guardó la base. **Esos totales deben ser iguales a los del paso 1.**

- Un producto con un nombre **parecido a otro del mismo archivo** (por ejemplo dos tonos del mismo labial) se carga igual.
- Uno parecido a un producto **que ya estaba en la app** se salta y se avisa con ⚠: decide en la app si es el mismo (Agregar stock) o uno nuevo (Producto nuevo).

### 4. Si algo falla a medias

Corre otra vez el mismo comando con `--aplicar`. Los productos ya cargados no se duplican: salen como «ya estaban». El código de cada producto sale del nombre normalizado, así que **no cambies los nombres entre un intento y otro**; un nombre cambiado se carga como producto nuevo.

## Después de cargar

1. En la app, Inventario: revisa algunos productos al azar (precio, cantidad, proveedor).
2. Perfil → Negocio: desactiva las categorías que no se usan (por ejemplo «Bisutería», que viene por defecto).
3. Los nombres marcados para revisar (por ejemplo los que terminan en «A» y «B») se corrigen en Editar producto.
4. Borra o guarda en un lugar seguro el archivo CSV.
