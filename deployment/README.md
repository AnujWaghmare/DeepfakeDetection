# Deployment Guide for Deepfake Detection Platform

This guide provides instructions for deploying the FastAPI backend to Azure App Service and AWS EC2.

## Prerequisites

- Docker installed on your local machine.
- An Azure account with an active subscription.
- An AWS account with an active subscription.

## Deployment to Azure App Service

1.  **Build and Push the Docker Image:**
    
    *   Navigate to the `backend` directory.
    *   Build the Docker image: `docker build -t deepfake-backend .`
    *   Log in to your Azure container registry: `az acr login --name <your-registry-name>`
    *   Tag the image: `docker tag deepfake-backend <your-registry-name>.azurecr.io/deepfake-backend`
    *   Push the image: `docker push <your-registry-name>.azurecr.io/deepfake-backend`
2.  **Create an Azure App Service:**
    
    *   In the Azure portal, create a new "Web App for Containers".
    *   Configure the app service to use the Docker image you pushed to your container registry.
    *   Set the necessary environment variables (if any).
    *   Enable GPU support if required by selecting a suitable App Service Plan.
3.  **Deploy:**
    
    *   Create the App Service. Azure will pull the Docker image and deploy the application.

## Deployment to AWS EC2

1.  **Build and Push the Docker Image:**
    
    *   Follow the same steps as for Azure to build the Docker image.
    *   Log in to your AWS Elastic Container Registry (ECR): `aws ecr get-login-password --region <your-region> | docker login --username AWS --password-stdin <your-aws-account-id>.dkr.ecr.<your-region>.amazonaws.com`
    *   Tag the image: `docker tag deepfake-backend <your-aws-account-id>.dkr.ecr.<your-region>.amazonaws.com/deepfake-backend`
    *   Push the image: `docker push <your-aws-account-id>.dkr.ecr.<your-region>.amazonaws.com/deepfake-backend`
2.  **Launch an EC2 Instance:**
    
    *   In the AWS console, launch a new EC2 instance.
    *   Choose an Amazon Machine Image (AMI) that supports Docker (e.g., Amazon Linux 2).
    *   Select an instance type with GPU support if needed (e.g., `p2`, `p3`, `g4` instances).
    *   Configure the instance details, including security groups to allow traffic on port 8000.
3.  **Deploy the Application:**
    
    *   Connect to the EC2 instance.
    *   Install Docker and the AWS CLI.
    *   Pull the Docker image from ECR.
    *   Run the Docker container: `docker run -d -p 8000:8000 <your-aws-account-id>.dkr.ecr.<your-region>.amazonaws.com/deepfake-backend`
