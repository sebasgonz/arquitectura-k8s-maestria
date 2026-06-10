# arquitectura-k8s-maestria

Proyecto de la Maestría en Arquitectura de Software — Universidad de La Sabana  
Módulo: DevOps — Laboratorio 1: Pipelines CI/CD

**Autor:** Sebastián González Mosquera  
**Stack:** Node.js · Docker · Kubernetes · Helm · ArgoCD · GitHub Actions · Jenkins

---

## Descripción

Microservicio Node.js desplegado en Kubernetes mediante GitOps con ArgoCD.
Se implementaron dos pipelines:

| Pipeline | Herramienta | Propósito |
|----------|-------------|-----------|
| **CI** | GitHub Actions | Validación automática ante cada push/PR |
| **CD** | Jenkins | Build de imagen, publicación en DockerHub y actualización del chart |

---

## Estructura del repositorio

arquitectura-k8s-maestria/
├── .github/
│   └── workflows/
│       └── ci.yml          # Pipeline CI
├── microservice/           # Código fuente Node.js
│   ├── Dockerfile
│   └── package.json
├── maestria-chart/         # Helm chart para K8s
├── Jenkinsfile             # Pipeline CD
└── maestria-gitops-app.yaml # ArgoCD Application

---

## Flujo CI/CD

git push → GitHub Actions CI ✅ → Jenkins CD → DockerHub
↓
values.yaml actualizado
↓
ArgoCD → Kubernetes

---

## Ejecutar localmente

```bash
cd microservice
npm install
npm test
docker build -t arquitectura-k8s-maestria:dev .
docker run -p 3000:3000 arquitectura-k8s-maestria:dev
```