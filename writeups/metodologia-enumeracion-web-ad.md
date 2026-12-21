---
title: Metodología estructurada de enumeración Web y Active Directory
category: Metodología
difficulty: Metodología
date: 2026-12-18
readTime: 6 min
tags: [Pentesting, Web, Active Directory, CPTS, OSCP, Reporting]
---

## Por qué la metodología gana a los trucos sueltos

Uno de los mayores saltos técnicos al pasar de resolver máquinas aisladas a afrontar exámenes realistas como **HTB CPTS** o la preparación de **OSCP (PEN-200)** no es conocer un exploit más, sino mantener una **metodología disciplinada, repetible y documentada**.

Cuando un entorno tiene varios hosts, subredes internas y múltiples servicios web, improvisar provoca túnel de visión. Este artículo resume el flujo de trabajo y los hábitos de documentación que utilizo en laboratorios autorizados.

## Fase 1: Reconocimiento disciplinado y mapa de superficie

Antes de tocar ningún vector de explotación, construyo una fotografía completa del alcance:

1. **Descubrimiento rápido de puertos TCP** seguido de enumeración detallada de versiones y scripts seguros únicamente sobre los puertos abiertos.
2. **Escaneo selectivo de puertos UDP críticos** (DNS, SNMP, Kerberos, TFTP) en paralelo mientras reviso servicios TCP.
3. **Resolución de virtual hosts y subdominios:** nunca asumir que la IP responde con el mismo contenido que el `Host` real; añadir los dominios descubiertos al `/etc/hosts` del entorno de laboratorio y enumerar vhosts antes de descartar un servidor web.

```text
[Alcance] ─▶ Descubrimiento rápido ─▶ Huella de versiones ─▶ Mapa de activos en Obsidian
                                                                    │
                                      ┌─────────────────────────────┴───────────────────────────┐
                                      ▼                                                         ▼
                            Superficie Web / API                                      Servicios / Dominio AD
```

## Fase 2: Auditoría de aplicaciones Web y APIs

En lugar de lanzar scanners ruidosos a ciegas, priorizo el **análisis manual con proxy interceptador** (Burp Suite) entendiendo primero la lógica de negocio:

- **Mapeo de roles y flujos:** registrar al menos dos usuarios con distinto privilegio cuando es posible para contrastar autorización en cada endpoint (IDOR / BOLA / escalada funcional).
- **Gestión de sesión y tokens:** revisar banderas de cookies, firma y claims de JWT, flujos de recuperación de contraseña y validación de cabeceras (`Host`, `Origin`, `X-Forwarded-*`).
- **Superficie de entrada:** identificar puntos donde el backend interactúa con el sistema de archivos, plantillas, parsers XML/JSON, consultas dinámicas o peticiones salientes del servidor (SSRF).
- **Descubrimiento dirigido:** fuzzing de rutas y parámetros ajustado a la tecnología real detectada (extensiones, rutas `/api/v1`, documentación Swagger/OpenAPI, archivos de configuración expuestos).

> Regla práctica: cada petición interesante se anota con su contexto completo (rol, endpoint, parámetro y comportamiento observado). Si algo falla, esa evidencia evita repetir pruebas dos horas después.

## Fase 3: Enfoque en entornos Active Directory

En redes corporativas simuladas, el objetivo rara vez es una vulnerabilidad aislada, sino **comprender relaciones de confianza y rutas de privilegio**:

| Etapa | Pregunta clave a responder | Evidencia a documentar |
| :--- | :--- | :--- |
| Enumeración inicial | ¿Qué usuarios, grupos, políticas y recursos compartidos son visibles? | Listas limpias de cuentas, shares y delegaciones |
| Análisis de grafo | ¿Qué relaciones (ACL, pertenencia a grupos, sesiones) conectan mi contexto actual con activos sensibles? | Ruta mínima verificada, nunca cambios innecesarios |
| Movimiento lateral y pivoting | ¿Qué subredes adicionales son accesibles desde el host comprometido? | Tabla de interfaces, túneles activos y puertos reenviados |
| Higiene operativa | ¿Qué credenciales o artefactos se probaron y en qué host? | Matriz usuario × host × protocolo para no perder trazabilidad |

## Fase 4: Documentación continua y mentalidad de informe

La lección más valiosa de la certificación **CPTS** es que **el hallazgo solo existe si puedes demostrarlo, reproducirlo y explicar cómo remediarlo**.

Por eso mantengo una estructura fija en Obsidian durante cada auditoría de laboratorio:

- **Resumen ejecutivo y cadena de ataque:** cómo encaja cada debilidad en el impacto real de negocio.
- **Reproducción paso a paso:** comandos exactos, peticiones HTTP relevantes y capturas limpias tomadas en el momento, nunca reconstruidas al final.
- **Severidad y causa raíz:** distinguir el síntoma técnico de la debilidad estructural (por ejemplo, permisos excesivos + ausencia de segmentación).
- **Recomendación accionable:** medidas concretas de mitigación tanto a corto plazo (contención) como a medio plazo (arquitectura y endurecimiento).

## Cierre

Publicar notas metodológicas y writeups de máquinas retiradas obliga a ordenar las ideas con claridad técnica. En futuras entradas de esta sección iré incorporando desgloses de laboratorios retirados, notas de metodología ofensiva y guías de endurecimiento Linux.
