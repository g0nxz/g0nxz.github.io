---
title: Laboratorio ofensivo y defensivo en 3 nodos: Proxmox VE, Wazuh SIEM y Kali GPU
category: Infraestructura
difficulty: Arquitectura
date: 2026-12-23
readTime: 9 min
tags: [Proxmox, Wazuh, OPNsense, Kali, MITRE, Pivoting, Hardening]
---

## Por qué separar producción, laboratorios y estación de ataque

En un homelab orientado a ciberseguridad ofensiva y *Purple Team* (preparación de **OSCP / CPTS / CWES**), mezclar servicios personales 24/7 con máquinas vulnerables o pruebas de red es un error clásico: un experimento mal aislado puede tumbar tu DNS, corromper contenedores o contaminar tu entorno diario.

La arquitectura que desplegué separa completamente los roles en **tres nodos físicos** interconectados por un switch Gigabit dedicado y enlazados en remoto mediante una red mesh cifrada (**Tailscale** con **Split DNS** exclusivo para dominios internos `*.srv`):

```text
                       [ Switch Gigabit LAN ]
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
┌───────────────────┐   ┌───────────────────┐   ┌───────────────────────┐
│ Nodo 1 · Prod 24/7│   │ Nodo 2 · Labs     │   │ Nodo 3 · Red Team     │
│ Fedora Server     │   │ Proxmox VE 9      │   │ Kali Rolling + GPU    │
│ • Caddy HTTPS CA  │   │ • vmbr1 (DMZ)     │   │ • Hashcat OpenCL/CUDA │
│ • AdGuard DNSSEC  │   │ • vmbr2 (Corp LAN)│   │ • Exegol + BloodHound │
│ • Backrest 3-2-1  │   │ • OPNsense + IDS  │   │ • /data 1 TB (ext4)   │
│ • Beszel (3 nodos)│   │ • Web/API + Nginx │   │ • NFS v4.2 → Proxmox  │
│ • n8n + WoL + /lab│   │ • Wazuh SIEM 4.14 │   │ • RustDesk Direct IP  │
└───────────────────┘   └───────────────────┘   └───────────────────────┘
```

## Nodo 2: Proxmox VE 9 sobre portátil reutilizado (hipervisor + SAI integrado)

Reutilizar un portátil con CPU de 8 núcleos (`i7-11800H`), 16 GB de RAM y NVMe de 512 GB como hipervisor **Proxmox VE 9** tiene una ventaja práctica muy infravalorada: **su propia batería actúa como SAI/UPS integrado** frente a microcortes eléctricos.

Para convertirlo en un nodo estable 24/7 sin degradar el hardware apliqué cinco ajustes clave:

- **Operación con tapa cerrada sin suspensión:** políticas en `/etc/systemd/logind.conf.d/` (`HandleLidSwitch=ignore`, `IdleAction=ignore`) y apagado automático de consola (`consoleblank=60`) para proteger el panel.
- **Protección de batería al 80 %:** activación del límite de carga de firmware mediante `msi-ec` (`/sys/class/power_supply/BAT1/charge_control_end_threshold`) persistido en un servicio `systemd`, evitando mantener las celdas al 100 % permanentemente.
- **Estabilidad de NVMe bajo carga de VMs:** parámetros de kernel `nvme_core.default_ps_max_latency_us=0 pcie_aspm=off` fijados en GRUB para evitar bloqueos de ahorro de energía (APST) durante operaciones intensivas de LVM-thin.
- **Aprovisionamiento en segundos:** plantilla **Ubuntu 24.04 Cloud-Init** preconfigurada con clave SSH Ed25519 y `qemu-guest-agent`, junto a plantillas LXC (`Debian 13`, `Ubuntu 24.04`, `Alpine`) para clonar máquinas limpias en menos de 10 segundos.
- **Acceso HTTPS integrado:** expuesto en `https://proxmox.srv` a través del reverse proxy Caddy del Nodo 1 (sin exponer puertos al exterior) y con SSH restringido a clave pública.

## Segmentación virtual y laboratorio Purple Team con Wazuh SIEM

Dentro de Proxmox, las prácticas se apoyan en *bridges* virtuales (`vmbr1` DMZ y `vmbr2` Corp LAN) y en un bucle real **ataque → telemetría → detección**:

| Escenario / VM | Rol en el laboratorio | Recursos / Estado | Objetivo de entrenamiento |
| :--- | :--- | :--- | :--- |
| **OPNsense + Suricata** | Firewall perimetral + IDS | `WAN` + `DMZ` (`vmbr1`) + `Corp LAN` (`vmbr2`) | Pivoting multicapa realista (`Ligolo-ng`, `Chisel`, `SOCKS5`) y evasión/detección IDS |
| **Lab Web/API Vulnerable** | OWASP Juice Shop, DVWA y VAmPI tras Nginx con logging + agente Wazuh | 3 GB RAM · snapshot `web-siem-ready` | Práctica offline OWASP Top 10 Web/API con Burp Suite generando telemetría real en tiempo real |
| **Wazuh SIEM 4.14 (All-in-One)** | Correlación SIEM + MITRE ATT&CK | 4 vCPU / 6 GB RAM · snapshot `wazuh-ready` | Detección en vivo de ataques propios tras `https://wazuh.srv` (fuerza bruta, escaneo, explotación web) |

### Pipeline real de detección (ataque → alerta MITRE ATT&CK)

En lugar de dejar el SIEM vacío, integré la VM vulnerable directamente con **Wazuh**:

1. **Reverse proxy Nginx con registro centralizado** delante de los contenedores vulnerables (Juice Shop, DVWA y VAmPI) escribiendo tráfico HTTP en `/var/log/nginx/access.log`.
2. **Agente Wazuh activo** en la VM vulnerable reenviando autenticación del sistema (`/var/log/auth.log`) y logs de acceso web al manager en tiempo real.
3. **Validación ofensiva → defensiva:** pruebas controladas de fuerza bruta SSH desde la estación Kali confirmaron el disparo inmediato de la **Regla `5712` (nivel 10)** mapeada a **MITRE ATT&CK `T1110` (Brute Force)** en el panel de Wazuh (`https://wazuh.srv`).
4. **Rollback en un clic:** ambas máquinas cuentan con snapshots limpios (`web-siem-ready` y `wazuh-ready`) para explotar sin miedo y restaurar el laboratorio en segundos.

## Nodo 3: Estación dedicada Kali Linux + GPU + almacenamiento compartido NFS

En lugar de sobrecargar el portátil principal con máquinas virtuales y diccionarios pesados, el tercer nodo actúa como estación de auditoría bajo demanda (despertable por red local mediante **Wake-on-LAN**):

- **Aceleración GPU para cracking:** instalación limpia de Kali Rolling (KDE Plasma X11 sin suspensión automática para ejecuciones largas) con cabeceras de kernel (`linux-headers-amd64`) y driver propietario NVIDIA DKMS + OpenCL/CUDA, verificado en `hashcat -I` para auditoría de hashes NTLM/Kerberoast.
- **Separación de sistema y datos pesados:** un segundo SSD de 1 TB en `ext4` montado por UUID en `/data` aloja la raíz de **Docker (`/data/docker`)**, entornos desechables de **Exegol**, **BloodHound CE** bajo demanda, wordlists (`SecLists`, `rockyou`) y binarios de pivoting (`Ligolo-ng` proxy/agentes Linux y Windows, `Chisel`, `PEASS`).
- **Almacén compartido NFS v4.2 para Proxmox:** `/data/proxmox` se exporta exclusivamente hacia el hipervisor con montaje `soft` y timeouts cortos (`vers=4.2,soft,timeo=50,retrans=2`), aportando ~900 GB adicionales para ISOs y copias de VMs sin bloquear Proxmox cuando la torre está apagada.
- **Acceso remoto de baja latencia:** control de escritorio mediante **RustDesk en modo Direct IP** exclusivamente por LAN o túnel Tailscale (sin relays públicos) y bóveda de notas sincronizada mediante *Deploy Key* SSH de mínimo privilegio.

## Observabilidad unificada, Split DNS y automatización

- **Monitorización de los 3 nodos en Beszel:** métricas en vivo de CPU, RAM, discos, tráfico de red, temperaturas y estado de batería del hipervisor Proxmox desde un único panel interno (`https://beszel.srv`).
- **Orquestación remota desde Telegram + n8n:** encendido/apagado ordenado bajo demanda de las VMs del laboratorio (`/lab on|off`) y Wake-on-LAN de la estación Kali (`/torre`), evitando consumo innecesario cuando el laboratorio no está en uso.
- **Split DNS en Tailscale:** todas las consultas `*.srv` resuelven exclusivamente contra AdGuard Home con DNSSEC, sin interferir con el tráfico DNS general al trabajar fuera de casa.

## Próximos pasos

Con el ciclo completo Red/Blue Team operativo y automatizado, las siguientes iteraciones en este laboratorio serán:

1. Desplegar el escenario completo de **pivoting en 3 capas** tras OPNsense + Suricata y un mini-entorno **Active Directory** en `vmbr2` para practicar túneles con `Ligolo-ng`.
2. Escribir **reglas personalizadas en Wazuh** para detectar patrones de explotación web/API (SQLi, SSTI, SSRF, fuzzing) y reenviar alertas críticas al bot de Telegram.
