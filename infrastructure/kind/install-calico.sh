#!/bin/bash

set -euo pipefail

CALICO_VERSION="v3.33.0"

echo "Installing Calico CNI..."

kubectl apply -f \
  "https://raw.githubusercontent.com/projectcalico/calico/${CALICO_VERSION}/manifests/calico.yaml"

echo "Waiting for Calico..."

kubectl rollout status daemonset/calico-node \
  -n kube-system \
  --timeout=300s

echo "Waiting for nodes..."

kubectl wait \
  --for=condition=Ready nodes \
  --all \
  --timeout=600s

echo "Calico installation completed."

kubectl get nodes
kubectl get pods -n kube-system
