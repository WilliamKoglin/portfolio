# MLP portfolio

A static React and Vite portfolio. The network connects each node to every node in the next layer. The site runs entirely in the browser.

## Run locally

From the repository root, use Node.js 20.19+ or 22.12+.

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open the local URL printed by Vite. To check the production build, run `npm --prefix frontend run build` and then `npm --prefix frontend run preview`.

## Edit content

Edit `frontend/content.json` to change the layers and nodes. The home node holds your name and introduction. Each node needs a unique, stable `id`, a `layer` matching a layer ID, a `title`, and a `summary`. Optional fields include `projects` (an array of project node IDs whose skills are inherited), `nodeText` (the text displayed inside nodes without images), `subtitle`, `skills` (an array of strings), `sections` (objects with `title` and `text`), `image`, and `placeholder`. Node order within a layer follows the order in the JSON. Add a node to an existing layer to extend the network automatically. Keep the configured home and survey IDs in sync with their nodes.

Images live in `frontend/public/images/` and `frontend/public/pimages/`. Set a node's image to a path such as `/pimages/productforge.png`. The original image files have been preserved. Resized copies for display live in `frontend/public/project-images/`.

Edit URLs in `frontend/links.json`. Profile links include contact, resume, and social links. Project links are keyed by node ID. A null resume or form URL is shown as pending until configured.

## Google Form

Create a Google Form with a node question and an optional comment question. In Google Forms, use the pre-filled link feature to find the numeric `entry` IDs for those questions. Set `survey.formUrl` to the published form URL and set `nodeEntryId` and `commentEntryId` to those numeric IDs in `links.json`. The survey opens the form in a new tab with the configured answers prefilled. Visitors submit directly to Google Forms. Without entry IDs, the form opens without those answers prefilled.

## Deploy on AWS Amplify Hosting

Connect this repository and branch to Amplify Hosting. The root `amplify.yml` installs dependencies and publishes `frontend/dist`. Use a current supported Node.js version matching the local requirement. No server, database, analytics, or form service is included. Node links use URL fragments, such as `/#flight-buffer-model`, so static hosting needs no route rewrites. Check the current Amplify pricing and account limits before deployment.

For an experience, set `"projects": ["product-forge"]` to include the project and inherit its skills. Any explicitly listed skills are combined and deduplicated.
