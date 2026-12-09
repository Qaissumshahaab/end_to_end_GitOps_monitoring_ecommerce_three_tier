#!/bin/bash
set -euo pipefail

echo "Creating Argo CD namespace..."
kubectl create namespace argocd --dry-run=client -o yaml | kubectl apply -f -

echo "Installing Argo CD..."
kubectl apply \
  --server-side \
  --force-conflicts \
  -n argocd \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

echo "Waiting for Argo CD..."
kubectl wait \
  --for=condition=Available \
  deployment \
  --all \
  -n argocd \
  --timeout=600s

echo "Argo CD installation completed."
kubectl get pods -n argocd

