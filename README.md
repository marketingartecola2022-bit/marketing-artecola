# Marketing Artecola

Plataforma principal de Marketing Artecola Perú.

| Vista | Ruta | Acceso |
|---|---|---|
| Inicio del portal | `#/` | Libre |
| Registro de leads y ruleta | `#/ruleta` | Libre (clientes en activaciones) |
| Solicitud de merch | `#/merch` | Cuenta con correo **@artecola.com.pe** |
| Material de apoyo y punto de venta | `#/material` | Cuenta con correo **@artecola.com.pe** |
| Panel de administración | `#/admin` | Solo administradores (`admin_emails`) |

**Stack:** React + Vite (sitio estático en GitHub Pages, carpeta `docs/`) + Supabase `marketing-artecola` (São Paulo): base de datos, inicio de sesión y archivos.

## Seguridad
- Solo se pueden crear cuentas con correo `@artecola.com.pe` (lo impide la base, no solo el formulario) y deben confirmar su correo.
- Las reglas (RLS) y funciones de la base controlan todo: sin saldo negativo, solicitudes que no descuentan stock, entrega única, rechazo sin movimiento, 1 giro por celular por campaña y premios que nunca salen sin stock.
- La clave de `src/platform/supabase.ts` es la publicable: es pública por diseño.
- Para agregar otro administrador: `insert into admin_emails values ('correo@artecola.com.pe');`

## Desarrollo
```sh
npm install
npm run dev      # local
npm run build    # compila en docs/ (lo que publica GitHub Pages)
```

## Fases
1. Base, acceso Artecola, leads + ruleta, merch y material de apoyo ✔
2. Integrar vouchers Sodimac (hoy enlazado a su panel actual)
3. Migrar los saldos reales del inventario desde el sitio anterior (hoy: carga inicial del Excel)
4. Reporte de share of shelf (foto de góndola + análisis)
5. Extras: WhatsApp a leads, reporte de ROI, mapa de tiendas
