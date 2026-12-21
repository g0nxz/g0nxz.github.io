---
title: Arquitectura y hardening de un homelab Linux 24/7
category: Infraestructura
difficulty: Arquitectura
date: 2026-12-20
readTime: 7 min
tags: [Linux, Hardening, Docker, Caddy, DNSSEC, Restic]
---

## Objetivo y principios de diseño

Montar un servidor doméstico para alojar servicios personales y automatizaciones es sencillo; mantenerlo **24/7 con superficie de ataque mínima, backups verificables y despliegue reproducible** requiere aplicar disciplina de administración de sistemas y seguridad defensiva desde el primer día.

El diseño sigue cinco principios:

- **Cero exposición directa a Internet:** ningún puerto abierto en el router. Todo el acceso remoto pasa por una red mesh cifrada (WireGuard / Tailscale) con ACLs.
- **Mínimo privilegio en contenedores:** todos los puertos de aplicación se enlazan exclusivamente a `127.0.0.1` y solo el reverse proxy escucha en la interfaz local.
- **TLS interno real:** cada servicio dispone de dominio interno (`*.srv`) servido con HTTPS mediante una autoridad certificadora local (`Caddy Local Authority`) instalada únicamente en dispositivos propios.
- **Defensa en profundidad en el host:** SSH endurecido con claves Ed25519, firewall restrictivo, prevención de fuerza bruta y observabilidad con alertas.
- **Backups 3-2-1 cifrados y automáticos:** instantáneas deduplicadas en disco local replicadas a almacenamiento externo, más infraestructura versionada como código (IaC) en repositorio privado.

## Topología lógica

La arquitectura separa la resolución DNS, la terminación TLS, la ejecución de aplicaciones y la capa de copias de seguridad:

```text
[Dispositivos LAN / Red Mesh VPN]
        │
        ├─ DNS (DoH / DoT + DNSSEC) ──▶ AdGuard Home (rewrites *.srv)
        │
        └─ HTTPS :443 ──▶ Caddy Reverse Proxy (CA interna + cabeceras de seguridad)
                              │
                              ├──▶ Panel unificado y apps estáticas (sin frameworks)
                              ├──▶ Automatización de flujos (n8n, 127.0.0.1)
                              ├──▶ Gestión de backups (Backrest / Restic, 127.0.0.1)
                              └──▶ Métricas (via docker-socket-proxy solo lectura)
```

> Nota: al no publicar puertos al exterior, la superficie de ataque frente a escaneos masivos de Internet es nula y el esfuerzo defensivo se concentra en el aislamiento entre contenedores, la integridad del host y la recuperación ante desastres.

## Endurecimiento del sistema base

### SSH y firewall

En Fedora Server el acceso administrativo se restringe a clave pública **Ed25519**, deshabilitando autenticación por contraseña y acceso directo como `root`:

```ini
# /etc/ssh/sshd_config.d/99-hardening.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AllowUsers admin
MaxAuthTries 3
```

El firewall (`firewalld`) únicamente permite los servicios estrictamente necesarios en la zona local (`ssh`, `http`, `https`, `dns`) y descarta el resto por defecto. Se complementa con `fail2ban` monitorizando el journal de `sshd`.

### Aislamiento de Docker y socket proxy

Montar `/var/run/docker.sock` directamente en contenedores de monitoreo o paneles equivale a conceder `root` en el host. Para evitarlo, se interpone un **docker-socket-proxy** que expone únicamente las llamadas `GET` necesarias en una red interna aislada (`internal: true`):

```yaml
services:
  docker-proxy:
    image: tecnativa/docker-socket-proxy:latest
    read_only: true
    environment:
      CONTAINERS: 1
      INFO: 1
      POST: 0
      EXEC: 0
      AUTH: 0
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks:
      - docker_ro
```

El resto de servicios siguen la misma línea:

- Enlace explícito a loopback (`127.0.0.1:puerto:puerto`) para impedir bypass del reverse proxy.
- `security_opt: ["no-new-privileges:true"]` y eliminación de capacidades innecesarias (`cap_drop: [ALL]`).
- Ficheros de entorno (`.env`) fuera de control de versiones y con permisos `0600`.

## DNS privado, TLS y resiliencia ante reinicios

La resolución interna de nombres se centraliza en **AdGuard Home** con:

1. **Upstreams cifrados (DoH / DoT)** y validación **DNSSEC** activada.
2. **Rewrites DNS** para resolver los subdominios internos (`*.srv`) directamente hacia la IP fija de la LAN del servidor.
3. **Política de reinicio y watchdog `systemd`:** en Linux con `systemd-resolved`, un corte eléctrico puede provocar carreras en el puerto `53`. Un servicio/timer de guarda verifica tras el arranque que `systemd-resolved` no ocupe el stub listener y que el contenedor DNS esté arriba y respondiendo.

Por delante de los servicios web, **Caddy** centraliza la terminación HTTPS, comprime respuestas (`zstd` / `gzip`) y añade cabeceras de endurecimiento (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`).

## Estrategia de backups 3-2-1 e IaC

| Capa | Herramienta | Frecuencia | Retención / Destino |
| :--- | :--- | :--- | :--- |
| Volúmenes y configuraciones | Restic + Backrest | Diaria (04:00) | Cifrado AES-256 local + réplica externa cifrada |
| Infraestructura (Compose, Caddy, timers) | Git + automatización | Tras cada snapshot | Repositorio privado sanitizado (sin `.env` ni claves) |
| Verificación de integridad | `restic check` + alertas | Periódica | Notificación automática del estado y tamaño |

Desacoplar la **infraestructura declarativa** (archivos Compose, Caddyfile, unidades `systemd` y scripts) de los **secretos y datos** permite reconstruir el servidor completo desde cero en minutos y auditar cada cambio mediante `git diff`.

## Lecciones aprendidas

- **Simplicidad sobre complejidad:** servir interfaces propias en HTML/CSS/JS puro detrás de Caddy reduce drásticamente el consumo de RAM, las dependencias vulnerables y el mantenimiento.
- **Un backup sin prueba de restauración no es un backup:** validar periódicamente la integridad del repositorio `restic` y automatizar alertas detecta fallos silenciosos antes de que importen.
- **Pensar en modo fallo (corte de luz / reset del router):** reservar la IP del servidor por MAC en el DHCP y contar con unidades `systemd` idempotentes ahorra horas de diagnóstico cuando algo externo se reinicia.
