# SheSecure Free Cloud Deployment Guide

This guide describes how to deploy the SheSecure backend online 24/7 for free so the Android APK operates as a standalone application over the Internet without requiring your PC to be running.

---

## Architecture Overview

Android APK (Mobile Data / Wi-Fi)
       │
       ▼  (HTTPS requests)
Public Cloud Host (Render.com / Railway)
       │
       ▼
FastAPI Server (backend/main.py)
       │
       ▼
SQLite Database (shesecure.db) & Master Crime Dataset

---

## 1. Prerequisites

1. A free GitHub account (https://github.com)
2. A free Render account (https://render.com)

---

## 2. Deploying to Render in 3 Steps

### Step 1: Push Project to GitHub

Open a terminal (PowerShell or Git Bash) in this project directory:

`ash
git init
git add .
git commit -m "Production release for SheSecure"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/shesecure.git
git push -u origin main
`

### Step 2: Create Free Web Service on Render

1. Log in to Render Dashboard (https://dashboard.render.com).
2. Click New + -> Web Service.
3. Select your repository.
4. Fill in the service configuration:
   - Name: shesecure-backend (or any unique name you choose)
   - Region: Singapore or Frankfurt (any region is fine)
   - Branch: main
   - Runtime: Python 3
   - Build Command: pip install -r backend/requirements.txt
   - Start Command: uvicorn backend.main:app --host 0.0.0.0 --port $PORT
   - Plan: Free
5. Under Advanced -> Environment Variables, add:
   - GOOGLE_MAPS_API_KEY = AIzaSyCuPSPNoM9EFFVEfJt11ykFrUro1ZwhHhU
   - PYTHON_VERSION = 3.11.0
6. Click Create Web Service.

Note: A render.yaml blueprint is also pre-configured in the repository root. If you choose New + -> Blueprint, Render will read render.yaml and configure these parameters automatically.

### Step 3: Verify Your Cloud Backend

Once deployed, Render provides your public URL:
https://<your-service-name>.onrender.com

Test it by visiting in your browser:
- https://<your-service-name>.onrender.com/health
  - Expected response: {"status":"ok","server":"SheSecure Production API","timestamp":...}

---

## 3. Connecting the Production APK

The newly generated APK has the default cloud base URL configured:
https://shesecure-backend.onrender.com/api

If your Render service URL differs from the default:
1. Open the SheSecure app on your phone.
2. On the Login or Sign Up screen, tap Configure in the top banner or tap the settings gear.
3. Enter your live cloud URL (for example: https://my-shesecure.onrender.com/api).
4. Tap Save & Ping. The app will immediately test the connection and store your URL.
