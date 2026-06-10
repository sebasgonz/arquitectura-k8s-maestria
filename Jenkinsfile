pipeline {
    agent any

    environment {
        IMAGE_NAME = 'arquitectura-k8s-maestria'
        DOCKERHUB_USER = 'sebasgonzm'
        IMAGE_FULL_NAME = "${DOCKERHUB_USER}/${IMAGE_NAME}"
        IMAGE_TAG = "${env.BUILD_NUMBER}"
        DOCKERHUB_CREDENTIALS = credentials('dockerhub-credentials')
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Clonando repositorio desde GitHub...'
                checkout scm
            }
        }

        stage('Instalar dependencias') {
            steps {
                echo 'Instalando dependencias de Node.js...'
                dir('microservice') {
                    sh 'npm ci'
                }
            }
        }

        stage('Pruebas') {
            steps {
                echo 'Ejecutando pruebas unitarias...'
                dir('microservice') {
                    sh 'npm test'
                }
            }
        }

        stage('Construir imagen Docker') {
            steps {
                echo "Construyendo imagen Docker..."
                dir('microservice') {
                    sh "docker build -t ${IMAGE_FULL_NAME}:${IMAGE_TAG} ."
                }
            }
        }

        stage('Publicar imagen en DockerHub') {
            steps {
                echo 'Publicando imagen en DockerHub...'
                sh 'echo $DOCKERHUB_CREDENTIALS_PSW | docker login -u $DOCKERHUB_CREDENTIALS_USR --password-stdin'
                sh "docker push ${IMAGE_FULL_NAME}:${IMAGE_TAG}"
            }
        }

        stage('Actualizar Helm chart') {
            steps {
                echo 'Actualizando tag de imagen en values.yaml...'
                sh "sed -i 's|tag:.*|tag: \"${IMAGE_TAG}\"|' maestria-chart/values.yaml"
            }
        }

    }

    post {
        success {
            echo 'Pipeline CD completado exitosamente.'
        }
        failure {
            echo 'El pipeline falló. Revisar los logs.'
        }
    }
}