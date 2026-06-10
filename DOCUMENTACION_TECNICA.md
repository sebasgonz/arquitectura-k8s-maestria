# Laboratorio 1: Configuración de Pipeline CI/CD
## Documentación Técnica

**Estudiante:** Sebastián González Mosquera  
**Programa:** Maestría en Arquitectura de Software — Universidad de La Sabana  
**Módulo:** DevOps  
**Repositorio:** https://github.com/sebasgonz/arquitectura-k8s-maestria

---

## 1. Introducción

Este documento describe la configuración e implementación de dos pipelines de automatización para una aplicación web alojada en GitHub: un pipeline de **Integración Continua (CI)** con **GitHub Actions** y un pipeline de **Entrega Continua (CD)** con **Jenkins**. La aplicación base es un microservicio Node.js que se despliega en un clúster Kubernetes mediante un Helm chart gestionado por ArgoCD.

La propuesta se enmarca en los principios DevOps de automatización, entrega frecuente y retroalimentación continua, eliminando las intervenciones manuales en el ciclo de vida del software y reduciendo el tiempo entre un cambio de código y su disponibilidad en producción.

---

## 2. Selección de Tecnologías

### 2.1 Tabla de herramientas

| Herramienta | Rol en el pipeline | Justificación |
|---|---|---|
| **GitHub Actions** | CI (Integración Continua) | Integración nativa con el repositorio GitHub, sin infraestructura adicional. Ideal para validación rápida en cada commit. |
| **Jenkins** | CD (Entrega Continua) | Motor de automatización maduro y extensible, con soporte nativo para Docker y Kubernetes. Permite definir pipelines como código (Jenkinsfile). |
| **Docker** | Empaquetado y portabilidad | Garantiza que el artefacto generado sea reproducible e independiente del entorno de ejecución. |
| **DockerHub** | Registro de imágenes | Repositorio público/privado accesible desde cualquier clúster Kubernetes, sin costos en niveles gratuitos. |
| **Helm** | Gestor de paquetes K8s | Parametriza los manifiestos Kubernetes y permite actualizar el tag de imagen sin editar YAML manualmente. |
| **ArgoCD** | GitOps / Despliegue continuo | Sincroniza automáticamente el clúster K8s con el estado declarado en el repositorio Git, implementando el patrón GitOps. |
| **Node.js 20** | Runtime de la aplicación | LTS activo al momento del proyecto, con soporte extendido y ecosistema npm maduro. |
| **ESLint** | Análisis estático | Detecta errores de código y problemas de estilo antes de ejecutar las pruebas, acortando el ciclo de feedback. |

### 2.2 Alineación con el ciclo de vida del software

```
Código → Build → Test → Análisis → Empaquetado → Publicación → Despliegue → Operación
  Git     npm    Jest   ESLint      Docker         DockerHub     Helm/ArgoCD   K8s
           └──────────── GitHub Actions (CI) ──────┘    └─── Jenkins (CD) ──────┘
```
---

## 3. Arquitectura del Sistema CI/CD

### 3.1 Diagrama de flujo integrado
┌─────────────────────────────────────────────────────────────────┐
│                        DESARROLLADOR                            │
│                    git push / pull request                       │
└─────────────────────────┬───────────────────────────────────────┘
│
▼
┌─────────────────────────────────────────────────────────────────┐
│                    GITHUB (Repositorio)                         │
│   Trigger automático → GitHub Actions Workflow                  │
└──────────┬──────────────────────────────────┬───────────────────┘
│ CI Pipeline                       │ Webhook (manual/auto)
▼                                   ▼
┌─────────────────────┐             ┌─────────────────────────────┐
│   GITHUB ACTIONS    │             │         JENKINS             │
│  1. Checkout        │             │  1. Checkout                │
│  2. npm ci          │             │  2. npm ci                  │
│  3. ESLint          │             │  3. npm test                │
│  4. npm test        │             │  4. docker build            │
│  5. docker build    │             │  5. docker push → DockerHub │
│  6. npm audit       │             │  6. Actualizar values.yaml  │
│  ✅ Valida código   │             │  ✅ Publica artefacto       │
└─────────────────────┘             └───────────────┬─────────────┘
│
┌───────────────▼─────────────┐
│         DOCKERHUB           │
│  sebasgonzm/arquitectura-   │
│  k8s-maestria:{tag}         │
└───────────────┬─────────────┘
│
┌───────────────▼─────────────┐
│           ARGOCD            │
│  Detecta cambio en          │
│  maestria-chart/values.yaml │
└───────────────┬─────────────┘
│
┌───────────────▼─────────────┐
│       KUBERNETES            │
│  Rolling update sin         │
│  tiempo de inactividad      │
└─────────────────────────────┘

### 3.2 Patrón GitOps

La arquitectura implementa el patrón **GitOps** el repositorio Git actúa como única fuente de verdad del estado deseado del clúster. ArgoCD monitorea continuamente el repositorio y reconcilia el estado real del clúster con el declarado en el `values.yaml` del Helm chart. Esto garantiza trazabilidad completa, rollback inmediato y consistencia entre entornos.

Pega esto (secciones 4 y 5):
markdown---

## 4. Pipeline CI con GitHub Actions

### 4.1 Configuración (`ci.yml`)

El workflow se activa automáticamente ante:
- **push** a las ramas `main` o `develop`
- **pull_request** hacia `main`

### 4.2 Etapas y su aporte a DevOps

**Checkout** — Descarga el código en el runner de GitHub. Garantiza reproducibilidad del entorno.

**Configurar Node.js con caché** — Instala Node.js 20 LTS y activa el caché de `node_modules`. Reduce el tiempo de instalación en ejecuciones subsiguientes.

**npm ci** — Utiliza estrictamente el `package-lock.json`, asegurando instalaciones reproducibles.

**ESLint (análisis estático)** — Identifica errores de código y violaciones de estilo sin ejecutar el programa.

**npm test** — Ejecuta el suite de pruebas unitarias. Cada prueba fallida bloquea el pipeline.

**docker build** — Construye la imagen Docker para verificar que el `Dockerfile` es válido.

**npm audit** — Escanea las dependencias en busca de vulnerabilidades conocidas.

---

## 5. Pipeline CD con Jenkins

### 5.1 Configuración (`Jenkinsfile`)

El Jenkinsfile define el pipeline usando sintaxis declarativa, almacenado como código en el repositorio. Aplica el principio de **Pipeline as Code**.

### 5.2 Etapas y su aporte a DevOps

**Checkout** — Clona el repositorio y registra branch y hash de commit para trazabilidad.

**Instalar dependencias** — `npm ci` garantiza un entorno de build limpio y reproducible.

**Pruebas** — Se repiten antes del build de producción (defensa en profundidad).

**Construir imagen Docker** — La imagen se etiqueta con el número de build de Jenkins para trazabilidad directa entre imagen y commit.

**Publicar imagen en DockerHub** — `docker push` sube la imagen al registro. Las credenciales se leen de Jenkins Credentials Manager, nunca expuestas en el código.

**Actualizar manifiesto Helm** — Modifica `values.yaml` con el nuevo tag. ArgoCD detecta el cambio e inicia el despliegue automático.

---

## 6. Integración con ArgoCD y Kubernetes

El archivo `maestria-gitops-app.yaml` define la Application de ArgoCD. Este recurso le indica a ArgoCD:
- Qué repositorio Git monitorear
- En qué ruta buscar el Helm chart
- En qué namespace de Kubernetes desplegar
- Con qué política de sincronización operar (automática o manual)

Cuando Jenkins actualiza el `values.yaml`, ArgoCD detecta la divergencia entre el estado declarado en Git y el estado real del clúster, y ejecuta un `helm upgrade` automático con **rolling update** sin tiempo de inactividad.

---

## 7. Relación con Escenarios Reales

Esta arquitectura replica el patrón utilizado en organizaciones tecnológicas maduras. En el contexto profesional del autor — integración de APIs para Telefónica Chile en el proyecto OnNet Fibra — la misma filosofía se aplica: los cambios en los contratos de APIs se validan automáticamente mediante pipelines antes de llegar a los entornos de QA o producción, evitando regresiones detectadas tardíamente y reduciendo el tiempo de coordinación entre equipos.

El patrón GitOps con ArgoCD es adoptado por empresas como Intuit, Codefresh y Weaveworks para gestionar cientos de microservicios en producción, garantizando consistencia entre entornos y auditoría completa de cambios.

---

## 8. Conclusión

Los dos pipelines configurados implementan los principios DevOps de automatización, retroalimentación rápida y entrega continua:

- **GitHub Actions** provee validación inmediata ante cada cambio, reduciendo el costo de detección de errores al momento más temprano posible del ciclo.
- **Jenkins** automatiza el empaquetado y la publicación del artefacto, eliminando pasos manuales propensos a error.
- **ArgoCD** cierra el ciclo automatizando el despliegue en Kubernetes mediante GitOps, convirtiendo el repositorio en la única fuente de verdad operativa.

---

## Referencias

- GitHub Actions Documentation. (2024). https://docs.github.com/actions
- Jenkins Pipeline Syntax. (2024). https://www.jenkins.io/doc/book/pipeline/syntax/
- Weaveworks. GitOps — Operations by Pull Request. https://www.weave.works/blog/gitops-operations-by-pull-request
- ArgoCD Documentation. (2024). https://argo-cd.readthedocs.io/