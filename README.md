# Three-Tier E-Commerce on Kind: GitOps, Security, Monitoring, and Backups

## Grafana screenshots

The following images are the supplied Grafana dashboard captures. They show
CPU/RAM, disk-write throughput, and backend-labeled latency/request panels.
The panels are useful examples of the monitoring view, but some metrics in
these screenshots are not currently emitted by this repository's application;
see the monitoring notes below.

### CPU and RAM

![Grafana CPU and RAM panels](images/cpu-ram.png)

The legend identifies `node-exporter:9100`, so these are node-level exporter
series. The screenshot's dashboard group is labeled `frontend`, but the
displayed series are not, by themselves, proof of frontend-container CPU or
memory.

### Disk write throughput

![Grafana disk write throughput panel](images/BPS.png)

This panel plots `node_disk_written_bytes_total` (shown as a rate in bytes
per second). Although the screenshot places it under a `mongodb` heading,
that metric is node disk I/O, not MongoDB-specific database I/O.

### Backend latency, errors, and HTTP requests

![Grafana backend latency, errors, and HTTP request panels](images/latency-errors-req.png)

The latency panel uses `demo_http_request_duration_seconds_bucket` and the
request/error panels show endpoint/status labels. The current backend exports
`http_requests_total` and does not define that `demo_http_request_duration`
histogram, so these panels may come from a demo or separately configured
dashboard and will not produce application latency values from this backend
without additional instrumentation.

This repository contains a e-commerce application and the Kubernetes
infrastructure used to run it. The application is a three-tier system:

1. **Frontend** — a React single-page application, built with Vite and served
   by unprivileged NGINX.
2. **Backend** — a Node.js/Express API that handles authentication, products,
   carts, and orders.
3. **Database** — a self-managed MongoDB 8.0 StatefulSet with a persistent
   volume. MongoDB is operated inside the cluster; it is not a managed cloud
   database.

The infrastructure folder adds Kind cluster configuration, Calico networking,
NGINX Ingress, Rancher Local Path storage, Helm charts, Argo CD GitOps,
Prometheus/Grafana monitoring, and scheduled MongoDB-to-S3 backups.

> **Important security notice:** the root `env` file contains hard-coded
> credentials and a webhook value. Do not copy those values into this README,
> a Git commit, a ticket, or chat. Treat them as exposed: rotate the affected
> MongoDB, AWS, Grafana/JWT, and Slack credentials, remove the values from the
> repository and its Git history, and recreate them in a secure secret store.
> The existing `.gitignore` does not exclude the root `env` file. Use the
> placeholder values below only as instructions; replace them locally with
> strong, unique values.

## Repository map

| Path | Purpose |
| --- | --- |
| `frontend/` | React/Vite user interface and NGINX runtime configuration |
| `backend/` | Express API, MongoDB models, authentication, and Prometheus metrics |
| `docker-compose.yml` | Optional local Docker Compose deployment |
| `.github/workflows/ci-security.yml` | CI security scans, image builds, scans, and Docker Hub publishing |
| `infrastructure/kind/` | Kind cluster definition, Calico installer, and NGINX Ingress values |
| `infrastructure/storageclass/` | Rancher Local Path Provisioner installer |
| `infrastructure/argocd/` | Argo CD installation helper, root application, child applications, and ImageUpdater |
| `infrastructure/helm/three_tier_helm/` | Frontend, backend, MongoDB, ingress, policy, and storage Helm templates |
| `infrastructure/monitoring/` | kube-prometheus-stack and MongoDB exporter chart, dashboards, monitors, and alert rules |
| `infrastructure/backup/` | MongoDB backup CronJob, service account, network policy, and S3 policy/lifecycle documents |
| `env` | Local command notes and secret-creation instructions; currently contains sensitive values and must be secured/rotated |

## How traffic and data flow

The browser opens `http://localhost`. Kind maps host ports 80 and 443 to
ports 30080 and 30443 on the control-plane container. The NGINX Ingress
controller uses those NodePorts and routes `/api` to the backend Service;
other paths go to the frontend Service. The frontend is served as static
files, and its API helper uses the same-origin `/api` path when no build-time
API URL is supplied.

The backend connects to the in-cluster MongoDB Service on TCP 27017. MongoDB
is a single-replica StatefulSet with a `ReadWriteOnce` PVC. This is a useful
development/lab setup, not a replicated or highly available MongoDB topology.
The repository does not configure MongoDB replica-set members or automatic
database failover.

## Prerequisites

Install and verify these tools before creating the cluster:

- Docker (or another Kind-supported container runtime)
- `kind`
- `kubectl`
- Helm 3
- Bash (Git Bash or WSL can be used on Windows to run the repository's `.sh` scripts)
- AWS CLI only if you will provision/configure S3 from your workstation
- `curl` or a browser for smoke testing

The commands below assume the repository root is the current directory and
that Bash, `kubectl`, `kind`, and Helm are available in `PATH`. The installed
cluster is named `production`; this is the local Kind cluster name, not a
recommendation to run this lab as a production service.

## Kind layout and node placement

`infrastructure/kind/kind-config.yaml` creates **three Kind nodes**: one
control-plane and two workers. The two workers are intended for different
workload classes:

- One worker gets `workload=apps` and runs the frontend, backend, and MongoDB.
- The other gets `workload=infra` and a `workload=infra:NoSchedule` taint; it
  runs the monitoring stack and the backup CronJob.

The app chart uses required node affinity for `workload=apps`; monitoring
components and the backup Job use `workload=infra` selectors and tolerations.
Because these are *required* scheduling rules, a missing label or taint
mistake leaves pods Pending. The repository does not automatically label or
taint nodes; do so after creating the cluster and before Argo CD syncs
workloads.

```bash
kind create cluster --config infrastructure/kind/kind-config.yaml
kubectl get nodes -o wide

# Substitute the actual Kind worker names shown by `kubectl get nodes`.
kubectl label node production-worker workload=apps
kubectl label node production-worker2 workload=infra
kubectl taint node production-worker2 workload=infra:NoSchedule

kubectl get nodes --show-labels
kubectl describe node production-worker2
```

Kind node names normally follow the shown pattern for this cluster name, but
always confirm them with `kubectl get nodes` before applying labels/taints.
The control-plane is not intended to host either workload class.

## Install prerequisites in order

### 1. Install Calico CNI

The Kind config sets `disableDefaultCNI: true`, so the cluster has no pod
network until a CNI is installed. Install Calico before expecting nodes or
pods to become Ready:

```bash
bash infrastructure/kind/install-calico.sh
kubectl get nodes
kubectl get pods -n kube-system
```

The script installs Calico v3.33.0 and waits for its DaemonSet and nodes. The
cluster uses pod CIDR `10.244.0.0/16` and Service CIDR `10.96.0.0/16`.

**Why Calico?** It provides pod networking (CNI) and enforces Kubernetes
NetworkPolicy resources. The application chart includes a default-deny policy
and explicit allow rules for ingress, API-to-database, metrics scraping, and
DNS. Without a policy-capable CNI, those policies may be accepted by the API
but not enforced. Calico is not the Ingress controller; those are separate
components.

### 2. Install NGINX Ingress

The repository uses the community `ingress-nginx` Helm chart. Despite the
values filename `nginx-ingress-values-f5.yaml`, its settings configure an
NGINX Ingress controller as a NodePort Service; this is not an F5 BIG-IP
controller integration.

```bash
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update
kubectl create namespace nginx-ingress
helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace nginx-ingress \
  --values infrastructure/kind/nginx-ingress-values-f5.yaml \
  --wait
kubectl get pods,svc -n nginx-ingress
```

The values use HTTP NodePort 30080 and HTTPS NodePort 30443, matching the
Kind host port mappings for 80/443. The application Ingress host is
`localhost` and TLS is disabled by default.

### 3. Install Rancher Local Path Provisioner

MongoDB needs a StorageClass for its PVC. Install the provisioner before
syncing the application:

```bash
bash infrastructure/storageclass/rancher_local_path_storage_provisioner.sh
kubectl get pods -n local-path-storage
kubectl get storageclass
```

The MongoDB PVC requests 10Gi with StorageClass `local-path`. Rancher Local
Path creates node-local directories and is appropriate for a local Kind lab;
it is not shared storage, a backup, or a highly available storage system. A
volume is tied to the node where it was provisioned and can be lost when the
Kind cluster/node is removed. Confirm that a StorageClass named `local-path`
exists before proceeding.

### 4. Install Argo CD

```bash
bash infrastructure/argocd/install-argocd.sh
kubectl get pods -n argocd
```

The helper installs the current `stable` Argo CD manifest and waits for its
Deployments. For repeatable use, pin the Argo CD release rather than relying
on the moving `stable` URL.

**Argo CD Image Updater is separate.** The helper above installs Argo CD, not
the Image Updater controller or its CRDs. Install a compatible Image Updater
release using its upstream instructions before applying
`infrastructure/argocd/image-updater.yaml`; otherwise the `ImageUpdater`
custom resource cannot be reconciled.

### 5. Create namespaces and required secrets

Create these Secrets **before** applying the root Argo CD Application. The
application, monitoring, and backup pods refer to existing Secret objects;
the Helm charts do not create the required application or backup secrets.

```bash
kubectl create namespace ecommerce --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -

kubectl create secret generic mongodb-auth \
  --namespace ecommerce \
  --from-literal=MONGO_ROOT_USERNAME='<strong-mongodb-root-user>' \
  --from-literal=MONGO_ROOT_PASSWORD='<strong-mongodb-root-password>'

kubectl create secret generic backend-secrets \
  --namespace ecommerce \
  --from-literal=MONGODB_URI='mongodb://<app-user>:<url-encoded-password>@mongodb.ecommerce.svc.cluster.local:27017/ecommerce?authSource=ecommerce' \
  --from-literal=NODE_ENV='production' \
  --from-literal=JWT_SECRET='<random-long-unique-signing-secret>' \
  --from-literal=PORT='3000'

kubectl create secret generic frontend-secrets \
  --namespace ecommerce \
  --from-literal=VITE_API_BASE_URL=''
```

Use unique random values, not the example strings above. URL-encode special
characters in MongoDB usernames/passwords when embedding them in a MongoDB
URI. Protect shell history and do not put real credentials in checked-in
files. For a durable environment, use an external secret manager or an
encrypted-secrets workflow rather than manually maintained plaintext
Kubernetes Secrets.

The MongoDB StatefulSet consumes `mongodb-auth` keys
`MONGO_ROOT_USERNAME` and `MONGO_ROOT_PASSWORD` as the MongoDB initialization
root account. The backend Deployment consumes `backend-secrets` keys
`MONGODB_URI`, `NODE_ENV`, `JWT_SECRET`, and `PORT`. The frontend Deployment
expects `frontend-secrets` key `VITE_API_BASE_URL`.

**Database user guidance:** the current MongoDB pod initializes a root
account, but the backend URI is independently set in `backend-secrets`.
Do not run the application as MongoDB root. Connect to MongoDB with the
initialization root account once, create a least-privilege application user
with `readWrite` on the `ecommerce` database, and use that user's URI in
`backend-secrets`. The example URI above uses `authSource=ecommerce` for that
recommended user. If instead you set the URI to the root account, the app
will have database-wide administrative permissions.

MongoDB's initialization environment variables do not reset credentials on
an already-initialized data directory. If changing the root password after
the PVC is populated, update the MongoDB user in the database and all
dependent Secrets consistently; changing the Secret alone is insufficient.

#### Monitoring credentials and notifications

The `env` file also contains command notes for these additional Secrets:

| Secret | Namespace | Required data | Purpose/status |
| --- | --- | --- | --- |
| `grafana-admin` | `monitoring` | `admin-user`, `admin-password` | Intended Grafana login. The current `infrastructure/monitoring/values.yaml` does **not** reference it, so creating it alone does not configure Grafana. Set the kube-prometheus-stack Grafana `admin.existingSecret` to `grafana-admin` (the chart expects keys `admin-user` and `admin-password`) before relying on it. |
| `mongodb-exporter-uri` | `monitoring` | `mongodb-uri` | MongoDB exporter connection string. The current monitoring values do **not** reference this Secret; configure the exporter chart's `existingSecret.name` and key before expecting authenticated MongoDB metrics. |
| `slack-webhook` | `monitoring` | `url` | Alertmanager Slack webhook. Create a fresh Slack webhook and store only that URL in the Secret. |

Example creation (replace every placeholder locally):

```bash
kubectl create secret generic grafana-admin -n monitoring \
  --from-literal=admin-user='<grafana-admin-user>' \
  --from-literal=admin-password='<strong-grafana-password>'

kubectl create secret generic mongodb-exporter-uri -n monitoring \
  --from-literal=mongodb-uri='mongodb://metricsAgent:<url-encoded-password>@mongodb.ecommerce.svc.cluster.local:27017/admin?authSource=admin'

kubectl create secret generic slack-webhook -n monitoring \
  --from-literal=url='<new-slack-webhook-url>'
```

For metrics, create a dedicated MongoDB user (for example `metricsAgent`) in
the `admin` database with `clusterMonitor` and `readAnyDatabase` roles. Do not
use root credentials for the exporter. For Slack, the configuration routes
alerts to `#alerts`; update the channel/receiver if that is not your channel.

#### Backup credentials and AWS access

The backup CronJob reads two Secrets in the `ecommerce` namespace:

| Secret | Data keys | Used by |
| --- | --- | --- |
| `mongodb-backup-uri` | `MONGODB_BACKUP_URI` | `mongodump` init container |
| `aws-s3-backup` | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `S3_BUCKET`, `AWS_EC2_METADATA_DISABLED` | AWS CLI upload container |

Create a separate MongoDB backup user (for example `backupAgent`) in the
`admin` database with MongoDB's built-in `backup` role. Set
`MONGODB_BACKUP_URI` to that account's URI with `authSource=admin`; do not
reuse root or the app user. The AWS identity should be dedicated to this
backup task and have only the permissions it needs. The checked-in
`infrastructure/backup/s3-backup-policy.json` grants object upload and abort
multipart-upload permissions scoped to the `mongodb/` prefix; it does not
grant restore/download, delete, or bucket-administration permissions.

The policy document currently names a specific bucket ARN. If you choose a
different bucket, update its ARN before attaching the policy. Configure the
bucket with Block Public Access, versioning, server-side encryption, and the
checked-in 30-day lifecycle policy. The CronJob also requests SSE-S3
encryption on each upload. For a cloud Kubernetes cluster, prefer workload
identity (IAM Roles for Service Accounts/Pod Identity) over long-lived access
keys; this Kind setup uses a Kubernetes Secret for credentials.

```bash
kubectl create secret generic mongodb-backup-uri -n ecommerce \
  --from-literal=MONGODB_BACKUP_URI='mongodb://backupAgent:<url-encoded-password>@mongodb.ecommerce.svc.cluster.local:27017/admin?authSource=admin'

kubectl create secret generic aws-s3-backup -n ecommerce \
  --from-literal=AWS_ACCESS_KEY_ID='<dedicated-access-key-id>' \
  --from-literal=AWS_SECRET_ACCESS_KEY='<dedicated-secret-access-key>' \
  --from-literal=AWS_DEFAULT_REGION='<aws-region>' \
  --from-literal=S3_BUCKET='<bucket-name>' \
  --from-literal=AWS_EC2_METADATA_DISABLED='true'
```

The AWS IAM access key is not a MongoDB user. MongoDB has separate root,
application, metrics, and backup identities, each with a different purpose.

### 6. Sync the app-of-apps root

The root Application reads the child Application manifests from
`infrastructure/argocd/applications/children`. It creates these Argo CD
Applications:

- `ecommerce-app` — the application Helm chart in the `ecommerce` namespace
- `monitoring` — the monitoring Helm chart in the `monitoring` namespace
- `mongodb-backup` — Kubernetes manifests from `infrastructure/backup`

Apply the root after the prerequisites and Secrets are in place:

```bash
kubectl apply -f infrastructure/argocd/root-app.yaml
kubectl get applications -n argocd
kubectl get pods -n ecommerce
kubectl get pods -n monitoring
```

The root and child Applications use automated sync with prune and self-heal.
Argo CD continuously compares the live cluster with the configured Git
revision. `CreateNamespace=true` creates child destination namespaces, but it
does not create application credentials; those remain a prerequisite.

**Before deploying a fork:** the Argo CD Application manifests currently
point to a specific GitHub repository and the `main` branch. Update each
`repoURL` and revision to your own repository/branch as appropriate. Also
update the Docker Hub image repositories in the Helm values, ImageUpdater
resource, and workflow variables.

**Backup-directory rendering caveat:** the `mongodb-backup` Application uses
Argo CD's recursive directory source on `infrastructure/backup`, which also
contains JSON S3 policy/lifecycle documents. Directory sources are for
Kubernetes manifests, so validate the Application render/sync behavior with
your Argo CD version; exclude the JSON files with directory include/exclude
settings or move the AWS documents outside the sourced directory if they are
treated as invalid manifests.

## Image builds, CI scans, and image updates

### GitHub Actions workflow

`.github/workflows/ci-security.yml` runs for pushes to `test` and `main`, and
pull requests targeting `main`. The workflow runs these checks:

1. **Gitleaks** — scans the full Git history for secrets.
2. **Semgrep** — JavaScript, Node.js, and React rule packs.
3. **npm audit** — audits frontend and backend dependencies, failing on
   `high` or greater.
4. **OSV Scanner** — recursive dependency vulnerability scan.
5. **Hadolint** — lints the frontend and backend Dockerfiles.
6. **Checkov** — checks Dockerfiles, Kubernetes configuration, and GitHub
   Actions configuration.
7. **Trivy filesystem scan** — vulnerabilities, misconfigurations, and
   secrets; HIGH/CRITICAL findings fail the job when not ignored as unfixed.
8. **SonarCloud** — code quality/security analysis using repository variables
   and a token. The workflow does not wait for the SonarCloud quality gate.
9. **Trivy image scans** — scans the built frontend and backend images for
   HIGH/CRITICAL vulnerabilities; unfixed findings are ignored.

The workflow builds:

- `${DOCKERHUB_USERNAME}/three-tier-frontend`
- `${DOCKERHUB_USERNAME}/three-tier-backend`

Each build is tagged with `sha-${GITHUB_SHA}` and `latest`. Publishing is
configured only for pushes to `main`. Configure these GitHub repository
settings:

| GitHub setting | Type | Used for |
| --- | --- | --- |
| `DOCKERHUB_USERNAME` | Variable | Docker Hub account/repository prefix |
| `DOCKERHUB_TOKEN` | Secret | Docker Hub login and image push |
| `SONAR_ORGANIZATION` | Variable | SonarCloud organization |
| `SONAR_PROJECT_KEY` | Variable | SonarCloud project |
| `SONAR_TOKEN` | Secret | SonarCloud authentication |

**CI gate caveat:** the image-scan steps use `continue-on-error: true`, and the
build/push job is conditioned on `!cancelled()`. That condition can allow the
job to proceed after a required scan job fails; it is not a strict “publish
only if every scan passed” gate. Treat image scan results accordingly and
change the job condition/scan error handling before using this as a release
security gate.

### Argo CD Image Updater

`infrastructure/argocd/image-updater.yaml` defines an `ImageUpdater` for the
frontend and backend images, watching their `latest` tags with the `digest`
update strategy. The updater resolves the image digest and writes the
resulting Helm image parameters to the Argo CD Application (`ecommerce-app`).
Argo CD then deploys that digest-pinned image. The updater must be installed
and configured to authenticate to the registry if the images are private.

The configured write-back method is `argocd`, not Git. This changes the
Application's Helm parameters in the Argo CD control plane rather than
committing generated changes to the same Git repository. The root Application
has an `ignoreDifferences` rule for the child app's Helm parameters, which
prevents the root app from continuously undoing updater-written parameters
and causing a GitOps reconciliation loop.

Git write-back can be appropriate when image changes should be visible in
review history, but it creates commits. If the updater commits to the same
repository/path watched by Argo CD, those commits can trigger another
reconcile/update cycle and noisy automation. For a clean separation, keep
application source and deployment manifests in separate repositories and
configure the updater to write deployment changes to the infrastructure
repository. Protect that repository with review/branch policies and ensure
the updater can write only the intended files.

## Monitoring: exporters, scrape targets, and Grafana

The monitoring Helm chart depends on `kube-prometheus-stack` and
`prometheus-mongodb-exporter` (chart versions are recorded in
`infrastructure/monitoring/Chart.yaml` and `Chart.lock`). Prometheus, Grafana,
Alertmanager, the Prometheus Operator, kube-state-metrics, and the
node-exporter chart are configured for the `workload=infra` node. Prometheus
retention is two days (also capped at 1Gi); its PVC requests 2Gi. Grafana
requests a 1Gi persistent volume, and Alertmanager requests 1Gi.

| Component/exporter | What it provides | How this repo uses it |
| --- | --- | --- |
| **Backend `prom-client`** | Node.js process/default metrics and `http_requests_total` by method and status | Backend serves `/metrics`; `backend-monitor` is configured to scrape the backend Service every 30 seconds. |
| **NGINX Prometheus Exporter sidecar** | NGINX `stub_status` connection/request counters | Each frontend Pod has an `nginx-exporter` sidecar on 9113, reading `http://127.0.0.1:8080/stub_status`; `frontend-monitor` targets the frontend Service's `metrics` port every 30 seconds. |
| **MongoDB exporter** | MongoDB server status, connections, operation counters, and related MongoDB metrics | Installed as a dependency; it needs the metrics URI Secret and a ServiceMonitor configuration to scrape correctly. See the important configuration gaps below. |
| **kube-state-metrics** | Kubernetes object state: Pods, Deployments, Jobs, HPA, CronJobs, and resource requests/status | Used by Prometheus dashboards and alert rules, including pod restarts and backup job/cron status. |
| **node-exporter** | Host CPU, memory, filesystem, and other node-level metrics | Used by node CPU/memory alerts. Current node selector restricts it to the infra-labeled node, so it will not report every node in this three-node Kind cluster. |
| **kubelet/cAdvisor targets in kube-prometheus-stack** | Container CPU, memory, and runtime metrics | Used by application CPU/memory panels and the high-resource alerts. |

The provisioned dashboard is `Three Tier Ecommerce Monitoring` (UID
`ecommerce-monitoring`) from
`infrastructure/monitoring/dashboards/ecommerce-overview.json`. It has eight
panels: frontend CPU, frontend memory, backend CPU, backend HTTP requests per
second, MongoDB current connections, MongoDB insert/query/update/delete
operation rates, application pod restarts, and MongoDB exporter availability.
Grafana's dashboard sidecar discovers the ConfigMap labeled
`grafana_dashboard: "1"`.

The Prometheus rules include:

- Application CPU above 85% of CPU request for 5 minutes
- Application memory above 90% of memory request for 5 minutes
- More than three container restarts in 10 minutes
- MongoDB exporter down for 2 minutes
- Failed MongoDB backup Jobs
- No successful backup in more than 30 minutes
- Node CPU above 85% for 10 minutes or memory above 90% for 5 minutes

The Alertmanager configuration sends grouped alerts to Slack, sends resolved
notifications, waits 30 seconds before a group, and repeats every four hours.
It requires the `slack-webhook` Secret and a valid receiver configuration.

### Monitoring configuration checks before relying on metrics

The checked-in configuration contains several gaps that should be corrected
and verified before treating the dashboard/alerts as operational:

1. **Mongo exporter secret is not wired into the exporter chart.** The
   `mongodb-exporter-uri` Secret instructions exist in `env`, but
   `infrastructure/monitoring/values.yaml` does not set the dependency's
   `existingSecret`. Without it, the chart defaults to unauthenticated
   `mongodb://mongodb:27017`, while MongoDB requires authentication.
2. **Mongo exporter ServiceMonitor is disabled by the dependency's defaults.**
   Configure the dependency's `serviceMonitor.enabled` and make its Service
   Monitor discoverable by Prometheus.
3. **Prometheus's chart defaults select ServiceMonitors by release label.**
   The hand-authored backend/frontend ServiceMonitors do not currently have
   `release: monitoring`; likewise, the Mongo exporter ServiceMonitor needs a
   matching label. Add that label to the application monitors and configure
   the exporter ServiceMonitor's `additionalLabels`, or deliberately change
   Prometheus's selector policy.
4. **The MongoDB NetworkPolicy's exporter selector does not match the
   dependency's default pod labels.** The policy allows a monitoring pod
   labeled `app: mongodb-exporter`, whereas the exporter chart uses
   `app.kubernetes.io/name` and `app.kubernetes.io/instance` by default. Add
   the `app: mongodb-exporter` pod label in the dependency values or update
   the NetworkPolicy selector; otherwise MongoDB ingress can block the
   exporter.
5. **Grafana Secret is not referenced.** Creating `grafana-admin` does not
   override chart defaults unless Grafana's `admin.existingSecret` is set.
6. **Node exporter is limited to the infra node.** Its `nodeSelector` matches
   only `workload=infra`, so the node CPU/memory alerts do not represent all
   Kind nodes.

An example of the relevant dependency configuration (merge it into
`infrastructure/monitoring/values.yaml`; ensure the indentation is under the
existing `prometheus-mongodb-exporter:` key) is:

```yaml
kube-prometheus-stack:
  grafana:
    admin:
      existingSecret: grafana-admin

prometheus-mongodb-exporter:
  existingSecret:
    name: mongodb-exporter-uri
    key: mongodb-uri
  serviceMonitor:
    enabled: true
    additionalLabels:
      release: monitoring
  podLabels:
    app: mongodb-exporter
```

Also add `release: monitoring` under `metadata.labels` in
`backend-servicemonitor.yaml` and `frontend-servicemonitor.yaml`. Validate
the rendered manifests and the Prometheus **Targets** page after sync. For
node metrics on all nodes, remove the infra-only node selector from
`prometheus-node-exporter` (keep the infra selector for Prometheus/Grafana
themselves), then check the DaemonSet schedules as intended. These are
configuration changes to make; merely creating the Secrets does not fix the
gaps.

To access Grafana locally:

```bash
kubectl get svc -n monitoring
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80
```

Open `http://localhost:3000`. Use the credentials configured through the
Secret/Helm settings. If using the chart's generated default credential
instead, retrieve it from the chart-managed Grafana Secret rather than
putting a password in the README or command history. In Grafana, open
Dashboards and select **Three Tier Ecommerce Monitoring**.

Useful monitoring checks:

```bash
kubectl get servicemonitor -n monitoring
kubectl get pods -n monitoring -o wide
kubectl get prometheusrule -n monitoring
kubectl get jobs,cronjobs -n ecommerce
```

## MongoDB backup and restore

`infrastructure/backup/mongodb-backup-cronjob.yaml` runs every 20 minutes
(`*/20 * * * *`) with `concurrencyPolicy: Forbid`. Its Job is pinned to the
infra node. The `mongodump` init container creates a timestamped compressed
archive (`mongodump --archive --gzip`) in a size-limited temporary volume.
The AWS CLI container then uploads it to
`s3://$S3_BUCKET/mongodb/<timestamped-archive>` using SSE-S3. The Job does not
persist the local archive after completion; S3 is the backup destination.
Successful/failed Job history is retained for a limited time, and completed
Jobs are cleaned up after one day.

The backup NetworkPolicy allows the backup Pod to contact MongoDB on 27017,
cluster DNS on 53, and AWS endpoints on HTTPS 443. Its service account does
not mount a Kubernetes API token. The S3 lifecycle document expires current
objects after 30 days and handles noncurrent versions/incomplete multipart
uploads.

Inspect backup results:

```bash
kubectl get cronjob mongodb-backup -n ecommerce
kubectl get jobs -n ecommerce
kubectl logs -n ecommerce job/<job-name> -c mongodump
kubectl logs -n ecommerce job/<job-name> -c upload-to-s3
```

To restore, select the desired archive from S3, download it into a trusted
environment, and use the MongoDB backup account with
`mongorestore --uri='<restore-uri>' --archive='<archive-file>' --gzip`.
Plan the destination database and overwrite behavior before a restore; verify
the archive and recovered application data. The current IAM policy is
upload-only, so a separate, controlled restore identity/policy is required
for downloads. Backups are not verified restore tests until a restore has
actually been performed.

## Run locally without Kind (optional)

The root `docker-compose.yml` starts the frontend, backend, and MongoDB with
separate Docker networks and a named MongoDB data volume. It expects a local
`.env` file for `VITE_API_BASE_URL`, `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`,
`MONGO_DATABASE`, and `JWT_SECRET`. Create that file locally with
non-production values; never copy values from the checked-in `env` notes or
commit `.env`. Compose passes `VITE_API_BASE_URL` at container runtime, but
Vite substitutes `import.meta.env` while building the static frontend bundle;
the runtime value does not rewrite that bundle. The default relative `/api`
path and NGINX proxy are the expected local path unless the image is rebuilt
with a build-time API URL.

```bash
docker compose up --build
```

The Compose frontend is published on host port 8080. Unlike the Kind deploy,
Compose uses a root MongoDB URI for the backend in its current configuration;
use disposable local credentials only.

## Verification and troubleshooting

After sync:

```bash
kubectl get nodes --show-labels
kubectl get pods -A -o wide
kubectl get pvc -A
kubectl get ingress -n ecommerce
kubectl get applications -n argocd
curl -i http://localhost/
curl -i http://localhost/api/v1/status
```

Common symptoms:

- **Nodes stay NotReady:** confirm Calico pods are Ready; the Kind config
  intentionally disables the default CNI.
- **Pods Pending:** inspect `kubectl describe pod -n <namespace> <pod>` and
  confirm node labels, the infra taint/toleration, PVC binding, and resource
  availability.
- **MongoDB PVC Pending:** confirm `local-path` StorageClass exists and the
  provisioner is Ready.
- **Backend CrashLoop or not Ready:** verify `backend-secrets` key names,
  MongoDB URI encoding/authSource, MongoDB credentials, and MongoDB pod/PVC
  readiness.
- **Frontend cannot reach API:** ensure ingress-nginx is Ready, host mappings
  are in place, the application Ingress uses host `localhost`, and
  `/api` routes to the backend. Vite `VITE_API_BASE_URL` is normally a
  **build-time** value; setting it only in a running NGINX container does not
  rewrite already-built JavaScript.
- **Mongo exporter shows down/no Mongo metrics:** check all exporter
  configuration gaps above, Secret references, user roles, NetworkPolicy
  labels, and Prometheus Targets.
- **No backup uploaded:** inspect the CronJob/Job logs, both backup Secrets,
  node placement, MongoDB backup user's permissions, S3 bucket/policy/region,
  and NetworkPolicy egress.
- **Argo CD app is OutOfSync or degraded:** inspect the child Application
  events and sync error. Confirm repository URL/revision, required Secrets,
  Image Updater CRDs/controller, Helm rendering, and the backup JSON-file
  directory caveat.

## Operational limitations

- Kind and Local Path storage are for local learning/testing, not durable
  production infrastructure.
- MongoDB is a single replica; the PVC is not a substitute for backups.
- Kubernetes Secret objects are base64-encoded, not encrypted by virtue of
  being Secrets. Enable encryption at rest and restrict RBAC in real clusters.
- The current repo contains plaintext credential material in `env`; rotate
  credentials and purge the file from repository history before sharing or
  publishing.
- Image tags include `latest`; digest pinning by Image Updater improves
  deployment repeatability, but ensure the updater is installed and that the
  active Application reflects the expected digest.
- Review CI gate behavior, monitoring selector/label mismatches, and backup
  restore procedures before using this design for production data.
