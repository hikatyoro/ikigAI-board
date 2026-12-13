# GAS を更新するときは必ずこれを使う（新しいデプロイを増やさないため）。
# 1. コードを push
# 2. 決まったデプロイID を新しいバージョンに更新（URL は変わらない）
# 使い方: npm run gas:deploy
$ErrorActionPreference = "Stop"
$DeploymentId = "AKfycbyGFsPbQ6Ma1yfcfcR-bKwA0XMGuIYjlgISNJb8Q4ojOI_0ac_82owxJ4dds20LWUXQ-A"
Push-Location $PSScriptRoot
try {
  clasp push --force
  clasp deploy -i $DeploymentId -d ("ikigAI-board API " + (Get-Date -Format "yyyy-MM-dd HH:mm"))
} finally {
  Pop-Location
}
