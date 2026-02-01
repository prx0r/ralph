# Git Push Script - Push to Ralph Repository
Write-Host "Checking current git status..." -ForegroundColor Cyan

# Check current remote
git remote -v

Write-Host ""
Write-Host "Changing remote URL to https://github.com/prx0r/ralph" -ForegroundColor Yellow
git remote set-url origin https://github.com/prx0r/ralph.git

Write-Host ""
Write-Host "Verifying new remote URL: " -NoNewline
git remote -v

Write-Host ""
Write-Host "Adding all untracked files..." -ForegroundColor Yellow
git add .

Write-Host ""
Write-Host "Checking git status..." -ForegroundColor Cyan
git status

Write-Host ""
Write-Host "Committing changes..." -ForegroundColor Yellow
git commit -m "Initial commit: Molts live system with avatar generation and chutes framework"

Write-Host ""
Write-Host "Pushing to Ralph repository..." -ForegroundColor Green
git push -u origin main

Write-Host ""
Write-Host "Push completed successfully!" -ForegroundColor Green