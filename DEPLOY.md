# Deploying GeoAttend Pro prototype on Render

This is a static site (plain HTML/CSS/JS, no build step). `render.yaml` in this
folder tells Render how to host it. The folder must be the **root** of a Git repo.

## 1. Put the folder in GitHub
```bash
cd geoattend-pro-ui-prototype
git init
git add .
git commit -m "GeoAttend Pro UI prototype 1.0.3"
git branch -M main
git remote add origin https://github.com/<your-user>/geoattend-pro-prototype.git
git push -u origin main
```

## 2. Create the Blueprint on Render
1. Sign in at https://dashboard.render.com
2. Click **New > Blueprint**
3. Connect the GitHub repo and select the branch (`main`)
4. Review the detected service `geoattend-pro-prototype` and click **Apply**

Render builds and publishes the site. Your URL looks like
`https://geoattend-pro-prototype.onrender.com`.

## Alternative: manual Static Site
If you prefer not to use a Blueprint: **New > Static Site**, then set
- Build Command: `echo "no build"`
- Publish Directory: `.`

## Notes
- Open `index.html` as the entry page. All other pages link to each other with relative paths, so no rewrite rules are needed.
- Every page is sample data only. Nothing is stored or sent to a server.
- The site is marked `noindex` so search engines skip the prototype. Remove the `X-Robots-Tag` header in `render.yaml` when you want it indexed.
- Updating: push to `main` and Render redeploys automatically.
