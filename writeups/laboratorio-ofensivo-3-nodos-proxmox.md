---
title: Laboratorio ofensivo y defensivo en 3 nodos: Proxmox VE, OPNsense y Kali GPU
category: Infraestructura
difficulty: Arquitectura
date: 2026-12-23
readTime: 8 min
tags: [Proxmox, OPNsense, Kali, Pivoting, Wazuh, NFS, Hardening]
---

## Por qué separar producción, laboratorios y estación de ataque

En un homelab orientado a ciberseguridad ofensiva (preparación de **OSCP / CPTS / CWES**), mezclar servicios personales 24/7 con máquinas vulnerables o pruebas de red es un error clásico: un experimento mal aislado puede tumbar tu DNS, corromper contenedores o contaminar tu entorno diario.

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
│ • n8n + WoL       │   │ • Web/API Vuln    │   │ • NFS v4.2 → Proxmox  │
└───────────────────┘   │ • Wazuh SIEM      │   └───────────────────────┘
                        └───────────────────┘
```

## Nodo 2: Proxmox VE 9 sobre portátil reutilizado (hipervisor + SAI integrado)

Reutilizar un portátil con CPU de 8 núcleos (`i7-11800H`), 16 GB de RAM y NVMe de 512 GB como hipervisor **Proxmox VE 9** tiene una ventaja práctica muy infravalorada: **su propia batería actúa como SAI/UPS integrado** frente a microcortes eléctricos.

Para convertirlo en un nodo estable 24/7 sin degradar el hardware apliqué cinco ajustes clave:

- **Operación con tapa cerrada sin suspensión:** políticas en `/etc/systemd/logind.conf.d/` (`HandleLidSwitch=ignore`, `IdleAction=ignore`) y apagado automático de consola (`consoleblank=60`) para proteger el panel.
- **Protección de batería al 80 %:** activación del límite de carga de firmware mediante `msi-ec` (`/sys/class/power_supply/BAT1/charge_control_end_threshold`) persistido en un servicio `systemd`, evitando mantener las celdas al 100 % permanentemente.
- **Estabilidad de NVMe bajo carga de VMs:** parámetros de kernel `nvme_core.default_ps_max_latency_us=0 pcie_aspm=off` fijados en GRUB para evitar bloqueos de ahorro de energía (APST) durante operaciones intensivas de LVM-thin.
- **Aprovisionamiento en segundos:** plantilla **Ubuntu 24.04 Cloud-Init** preconfigurada con clave SSH Ed25519 y `qemu-guest-agent`, junto a plantillas LXC (`Debian 13`, `Ubuntu 24.04`, `Alpine`) para clonar máquinas limpias en menos de 10 segundos.
- **Acceso HTTPS integrado:** expuesto en el dominio interno `https://proxmox.srv` a través del reverse proxy Caddy del Nodo 1 (sin exponer puertos al exterior) y con SSH restringido a clave pública.

## Segmentación virtual y escenarios de laboratorio

Dentro de Proxmox, toda la topología de prácticas se apoya en *bridges* virtuales sin interfaz física (`vmbr1` y `vmbr2`) para aislar completamente las máquinas vulnerables de la LAN doméstica:

| Escenario / VM | Rol en el laboratorio | Red / Recursos | Objetivo de entrenamiento |
| :--- | :--- | :--- | :--- |
| **OPNsense + Suricata** | Firewall perimetral + IDS | `WAN` + `DMZ` (`vmbr1`) + `Corp LAN` (`vmbr2`) | Pivoting multicapa realista (`Ligolo-ng`, `Chisel`, `SOCKS5`) y evasión/detección IDS |
| **Lab Web/API Vulnerable** | OWASP Juice Shop, DVWA y VAmPI en Docker | 3 GB RAM · snapshot `clean-base` | Práctica offline OWASP Top 10 Web y API con Burp Suite y rollback en 1 clic |
| **Wazuh SIEM (All-in-One)** | Detección Blue / Purple Team | 4 vCPU / 6 GB RAM (bajo demanda) | Correlación de alertas frente a ataques propios (enumeración, movimiento lateral, escalada) |

> Mantener un snapshot **`clean-base`** en cada máquina de laboratorio permite explotar, modificar servicios o probar persistencia sin miedo y devolver el entorno a estado limpio en un segundo.

## Nodo 3: Estación dedicada Kali Linux + GPU + almacenamiento compartido NFS

En lugar de sobrecargar el portátil principal con máquinas virtuales y diccionarios pesados, el tercer nodo actúa como estación de auditoría bajo demanda (despertable por red local mediante **Wake-on-LAN**):

- **Aceleración GPU para cracking:** instalación limpia de Kali Rolling con cabeceras de kernel (`linux-headers-amd64`) y driver propietario NVIDIA DKMS + OpenCL/CUDA, verificado en `hashcat -I` para auditoría de hashes NTLM/Kerberoast.
- **Separación de sistema y datos pesados:** un segundo SSD de 1 TB en `ext4` montado por UUID en `/data` aloja la raíz de **Docker (`/data/docker`)**, entornos desechables de **Exegol**, **BloodHound CE** bajo demanda, wordlists (`SecLists`, `rockyou`) y binarios de pivoting (`Ligolo-ng` proxy/agentes Linux y Windows, `Chisel`, `PEASS`).
- **Almacén compartido NFS v4.2 para Proxmox:** una carpeta `/data/proxmox` se exporta exclusivamente hacia la IP del hipervisor con montaje `soft` y timeouts cortos (`vers=4.2,soft,timeo=50,retrans=2`). Así Proxmox dispone de ~900 GB adicionales para ISOs pesadas y copias de VMs cuando la estación está encendida, sin colgarse jamás cuando está apagada.
- **Documentación sincronizada:** bóveda de apuntes técnicos sincronizada mediante clave SSH *Deploy Key* de mínimo privilegio (acceso acotado a un único repositorio), manteniendo separadas las evidencias de laboratorio y la configuración del sistema.

## Split DNS y acceso remoto sin conflictos

Para evitar colisiones de resolución entre los dominios internos (`*.srv`) y los servidores DNS públicos bloqueadores de anuncios al conectarse fuera de casa por VPN, se configuró **Split DNS** en Tailscale:

- Todas las consultas bajo el sufijo `srv` se enrutan exclusivamente al servidor DNS privado (AdGuard Home con DNSSEC).
- El tráfico DNS general resuelve contra upstreams cifrados rápidos sin depender de que el homelab responda para navegar por Internet.

## Próximos pasos

Con la base de tres nodos operativa y automatizada, las siguientes iteraciones en este laboratorio serán:

1. Desplegar el escenario completo de **pivoting en 3 capas** tras OPNsense + Suricata y documentar el flujo de túneles con `Ligolo-ng`.
2. Conectar agentes de **Wazuh** a máquinas objetivo para escribir casos prácticos de **Purple Team** (ataque ofensivo + regla y telemetría de detección).
