#!/bin/bash
# ============================================================
# Campus Reclaimed — DEV Deploy Script
# Builds Docker image, pushes to ECR, deploys to the
# campus-reclaimed-dev App Runner service.
#
# This script is ONLY for the multi-campus development/test
# environment. It NEVER touches the production App Runner
# service or the production Supabase project.
#
# Production deploys: use aws-deploy.sh
# ============================================================
# Usage:
#   ./aws-deploy-dev.sh                  # Full deploy (build + push + deploy)
#   ./aws-deploy-dev.sh build            # Build only
#   ./aws-deploy-dev.sh push             # Build + push to ECR
#   ./aws-deploy-dev.sh setup            # First-time setup (create ECR tag + App Runner)
# ============================================================

set -e  # Exit on any error

# ── Configuration ──
AWS_REGION="us-east-1"
AWS_ACCOUNT_ID="842675982987"
ECR_REPO="campus-reclaimed"            # Same ECR repo as production — different tag
APP_NAME="campus-reclaimed-dev"        # Separate App Runner service
IMAGE_TAG="dev"                        # :dev tag keeps dev image separate from :latest

# ── Dev Supabase credentials ──
# Fill these in after creating your campus-reclaimed-dev Supabase project.
# Settings → API → Project URL and anon/public key.
VITE_SUPABASE_URL="https://ndzouisliwaghlletngh.supabase.co"
VITE_SUPABASE_ANON_KEY="sb_publishable_qcr2mFFqEExVmqNU_ZdADg_m2YUjMgj"

# ── Derived values ──
ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
FULL_IMAGE="${ECR_URI}/${ECR_REPO}:${IMAGE_TAG}"

# ── Colors ──
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log()  { echo -e "${GREEN}✓${NC} $1"; }
warn() { echo -e "${YELLOW}⚠${NC} $1"; }
err()  { echo -e "${RED}✗${NC} $1"; exit 1; }
info() { echo -e "${BLUE}→${NC} $1"; }

# ── Identity guard: always deploy as doyler ──
export AWS_PROFILE=default
CALLER=$(aws sts get-caller-identity --query Arn --output text 2>/dev/null) \
  || err "AWS credentials for profile 'default' aren't working"
[[ "$CALLER" == *":user/doyler" ]] \
  || err "Wrong AWS identity: ${CALLER} (expected user/doyler)"
log "Deploying as ${CALLER}"

# ── Safety check: refuse to touch production ──
if [[ "$APP_NAME" == "campus-reclaimed" ]] && [[ "$IMAGE_TAG" == "latest" ]]; then
  err "This script is for the DEV environment only. Use aws-deploy.sh for production."
fi

# ── Validate config ──
validate_config() {
  if [[ "$VITE_SUPABASE_URL" == *"FILL_IN"* ]] || [[ "$VITE_SUPABASE_ANON_KEY" == *"FILL_IN"* ]]; then
    err "Dev Supabase credentials are not set.\n  Edit aws-deploy-dev.sh and replace FILL_IN_DEV_PROJECT_REF and FILL_IN_DEV_ANON_KEY\n  with the credentials from your campus-reclaimed-dev Supabase project."
  fi
}

# ── ECR Login ──
ecr_login() {
  info "Logging into ECR..."
  aws ecr get-login-password --region ${AWS_REGION} | \
    docker login --username AWS --password-stdin ${ECR_URI}
  log "ECR login successful"
}

# ── Build ──
build() {
  info "Building Docker image (dev)..."
  docker build --no-cache \
    --build-arg VITE_SUPABASE_URL="${VITE_SUPABASE_URL}" \
    --build-arg VITE_SUPABASE_ANON_KEY="${VITE_SUPABASE_ANON_KEY}" \
    --platform linux/amd64 \
    -t ${ECR_REPO}:${IMAGE_TAG} \
    .
  log "Docker image built: ${ECR_REPO}:${IMAGE_TAG}"
}

# ── Push ──
push() {
  ecr_login
  info "Tagging image for ECR..."
  docker tag ${ECR_REPO}:${IMAGE_TAG} ${FULL_IMAGE}
  info "Pushing to ECR..."
  docker push ${FULL_IMAGE}
  log "Image pushed: ${FULL_IMAGE}"
}

# ── First-time setup: create App Runner dev service ──
setup() {
  validate_config

  echo ""
  echo "═══════════════════════════════════════════════════"
  echo "  Campus Reclaimed — DEV Environment First-Time Setup"
  echo "═══════════════════════════════════════════════════"
  echo ""
  warn "This creates the campus-reclaimed-dev App Runner service."
  warn "It reuses the existing ECR repo (campus-reclaimed) with the :dev tag."
  echo ""

  # Build and push :dev image
  build
  push

  # Reuse the existing AppRunnerECRAccessRole (created by aws-deploy.sh setup)
  ROLE_ARN=$(aws iam get-role --role-name AppRunnerECRAccessRole --query 'Role.Arn' --output text 2>/dev/null) \
    || err "AppRunnerECRAccessRole not found. Run ./aws-deploy.sh setup first to create it."

  log "Using role: ${ROLE_ARN}"

  # Create the dev App Runner service
  info "Creating App Runner service: ${APP_NAME}..."
  aws apprunner create-service \
    --service-name ${APP_NAME} \
    --region ${AWS_REGION} \
    --source-configuration "{
      \"AuthenticationConfiguration\": {
        \"AccessRoleArn\": \"${ROLE_ARN}\"
      },
      \"AutoDeploymentsEnabled\": true,
      \"ImageRepository\": {
        \"ImageIdentifier\": \"${FULL_IMAGE}\",
        \"ImageRepositoryType\": \"ECR\",
        \"ImageConfiguration\": {
          \"Port\": \"8080\"
        }
      }
    }" \
    --instance-configuration "{
      \"Cpu\": \"0.25 vCPU\",
      \"Memory\": \"0.5 GB\"
    }" \
    --health-check-configuration "{
      \"Protocol\": \"HTTP\",
      \"Path\": \"/health\",
      \"Interval\": 10,
      \"Timeout\": 5,
      \"HealthyThreshold\": 1,
      \"UnhealthyThreshold\": 5
    }"

  echo ""
  log "Dev App Runner service created!"
  echo ""
  info "It takes 2-3 minutes for the service to start."
  info "Check status:"
  echo "  aws apprunner list-services --region ${AWS_REGION}"
  echo ""
  info "Get your dev URL:"
  echo "  aws apprunner describe-service --service-arn \$(aws apprunner list-services --region ${AWS_REGION} --query 'ServiceSummaryList[?ServiceName==\`${APP_NAME}\`].ServiceArn' --output text) --query 'Service.ServiceUrl' --output text"
  echo ""
  info "When you are done with multi-campus development, delete this service:"
  echo "  aws apprunner delete-service --service-arn <arn> --region ${AWS_REGION}"
  echo ""
}

# ── Deploy (update existing dev service) ──
deploy() {
  validate_config
  build
  push

  echo ""
  info "Image pushed with :dev tag. App Runner auto-deploy is enabled."
  info "The dev service will pick up the new image automatically within 1-2 minutes."
  echo ""

  # Print the dev service URL
  SERVICE_ARN=$(aws apprunner list-services \
    --region ${AWS_REGION} \
    --query "ServiceSummaryList[?ServiceName==\`${APP_NAME}\`].ServiceArn" \
    --output text 2>/dev/null)

  if [ -n "$SERVICE_ARN" ]; then
    SERVICE_URL=$(aws apprunner describe-service \
      --service-arn ${SERVICE_ARN} \
      --query 'Service.ServiceUrl' \
      --output text)
    log "Dev app: https://${SERVICE_URL}"
  else
    warn "Dev App Runner service not found. Run ./aws-deploy-dev.sh setup first."
  fi
}

# ── Main ──
case "${1:-deploy}" in
  setup)
    setup
    ;;
  build)
    validate_config
    build
    ;;
  push)
    validate_config
    build
    push
    ;;
  deploy|"")
    deploy
    ;;
  *)
    echo "Usage: $0 {setup|build|push|deploy}"
    echo ""
    echo "  setup   First-time: create campus-reclaimed-dev App Runner service"
    echo "  build   Build Docker image only"
    echo "  push    Build + push to ECR with :dev tag"
    echo "  deploy  Build + push + trigger App Runner update (default)"
    exit 1
    ;;
esac
