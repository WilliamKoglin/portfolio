const slugify = (value) => value
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const makeTechTags = (techstack = [], className = "project-tags") => {
  const tags = document.createElement("div");
  tags.className = className;

  techstack.forEach((tech) => {
    const tag = document.createElement("span");
    tag.textContent = tech;
    tags.append(tag);
  });

  return tags;
};

const makeProjectSections = (sections = []) => {
  const sectionList = document.createElement("div");
  sectionList.className = "project-description-sections";

  sections.forEach((section) => {
    const block = document.createElement("section");
    block.className = "project-description-section";

    const heading = document.createElement("h3");
    heading.textContent = section.title;
    const text = document.createElement("p");
    text.textContent = section.text;
    block.append(heading, text);

    if (section.image) {
      const image = document.createElement("img");
      image.className = "project-section-image";
      image.src = `pimages/${section.image}`;
      image.alt = section.imageAlt || "";
      image.draggable = false;
      image.onerror = () => image.remove();
      block.append(image);
    }

    sectionList.append(block);
  });

  return sectionList;
};

const makeProjectImage = (project) => {
  const image = document.createElement("img");
  image.className = "project-bar-image";
  image.alt = "";
  image.draggable = false;
  if (project.image) {
    image.src = `pimages/${project.image}`;
    image.onerror = () => {
      image.onerror = null;
      image.src = "images/githubicon.png";
      image.classList.add("project-bar-image-github");
    };
  } else {
    image.src = "images/githubicon.png";
    image.classList.add("project-bar-image-github");
  }
  return image;
};

const makeProjectLink = (url, label) => {
  const href = typeof url === "string" ? url.trim() : "";
  if (!href) return null;

  const link = document.createElement("a");
  link.className = "project-visit";
  link.href = href;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = label;
  return link;
};

const makeHomeProject = (project) => {
  const link = document.createElement("a");
  link.className = "project-bar";
  link.href = `projects.html#${slugify(project.name)}`;

  const copy = document.createElement("span");
  copy.className = "project-bar-copy";
  const heading = document.createElement("span");
  heading.className = "project-bar-heading";
  const title = document.createElement("strong");
  title.textContent = project.name;
  heading.append(title, makeTechTags(project.techstack, "project-bar-tags"));

  const description = document.createElement("span");
  description.className = "project-bar-description";
  description.textContent = project.shortDescription;
  copy.append(heading, description);
  link.append(copy, makeProjectImage(project));
  return link;
};

const makeProjectDetail = (project) => {
  const article = document.createElement("article");
  article.className = "project-detail";
  article.id = slugify(project.name);

  const meta = document.createElement("div");
  meta.className = "project-meta";
  const year = document.createElement("span");
  year.textContent = project.year;
  meta.append(year);

  const main = document.createElement("div");
  main.className = "project-detail-main";
  const copy = document.createElement("div");
  copy.className = "project-detail-copy";
  const title = document.createElement("h2");
  title.textContent = project.name;
  copy.append(title, makeProjectSections(project.sections), makeTechTags(project.techstack));

  const aside = document.createElement("div");
  aside.className = "project-detail-aside";
  const links = document.createElement("div");
  links.className = "project-detail-links";
  [
    [project.repository, "View Repository"],
    [project.liveLink, "Live Project"],
    [project.demoLink, "Watch Demo"],
  ].forEach(([url, label]) => {
    const link = makeProjectLink(url, label);
    if (link) links.append(link);
  });

  if (links.childElementCount) aside.append(links);
  if (project.image) {
    const image = document.createElement("img");
    image.className = "project-detail-image";
    image.src = `pimages/${project.image}`;
    image.alt = `${project.name} project image`;
    image.draggable = false;
    image.onerror = () => image.remove();
    aside.append(image);
  }

  main.append(copy);
  if (aside.childElementCount) main.append(aside);
  article.append(meta, main);
  return article;
};

const renderProjects = (projects) => {
  document.querySelectorAll("[data-project-list]").forEach((container) => {
    const render = container.dataset.projectList === "home" ? makeHomeProject : makeProjectDetail;
    container.replaceChildren(...projects.map(render));
  });
};

const projectsDataUrl = new URL("projects.json", document.currentScript.src);

fetch(projectsDataUrl)
  .then((response) => {
    if (!response.ok) throw new Error(`Could not load projects.json (${response.status})`);
    return response.json();
  })
  .then(renderProjects)
  .catch((error) => {
    document.querySelectorAll("[data-project-list]").forEach((container) => {
      const message = document.createElement("p");
      message.className = "project-load-error";
      message.textContent = "Projects could not be loaded. Please try again later.";
      container.replaceChildren(message);
    });
    console.error(error);
  });
