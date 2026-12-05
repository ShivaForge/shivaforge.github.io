const grid = document.getElementById('videoGallery');
const filters = document.getElementById('videoCategoryFilters');
const status = document.getElementById('videoGalleryStatus');

const make = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};

function renderTagSection(label, values, emptyText = '') {
  const section = make('section', 'video-card-meta-section');
  section.append(make('h4', 'video-card-meta-label', label));

  if (!values?.length) {
    section.append(make('p', 'video-card-meta-copy', emptyText));
    return section;
  }

  const list = make('ul', 'video-card-tags');
  for (const value of values) list.append(make('li', '', value));
  section.append(list);
  return section;
}

function renderTextSection(label, value) {
  const section = make('section', 'video-card-meta-section');
  section.append(make('h4', 'video-card-meta-label', label));
  section.append(make('p', 'video-card-meta-copy', value));
  return section;
}

function renderVideo(project) {
  const card = make('article', 'video-card');
  card.dataset.category = project.category;

  const frame = make('div', 'video-card-frame');
  const player = make('video', 'video-card-player');
  player.controls = true;
  player.playsInline = true;
  player.preload = 'metadata';
  player.setAttribute('aria-label', `${project.title} video`);
  if (project.poster) player.poster = project.poster;

  const parts = project.parts;
  let currentPart = 0;
  const progress = make('p', 'video-card-progress');
  const setPart = (index, play = false) => {
    currentPart = index;
    player.src = parts[index].src;
    player.load();
    progress.textContent = parts.length > 1
      ? `Part ${index + 1} of ${parts.length} · ${parts[index].label}`
      : parts[index].label;
    if (play) player.play().catch(() => {
      progress.textContent = `Part ${index + 1} is ready · press play to continue`;
    });
  };

  player.addEventListener('ended', () => {
    if (currentPart < parts.length - 1) setPart(currentPart + 1, true);
    else progress.textContent = parts.length > 1 ? 'All parts played' : parts[0].label;
  });
  setPart(0);

  frame.append(player);
  const body = make('div', 'video-card-body');
  body.append(make('span', 'video-card-category', project.category));
  if (project.project) body.append(make('p', 'video-card-project', project.project));
  body.append(make('h3', '', project.title));
  body.append(make('p', 'video-card-description', project.description));
  body.append(progress);

  const metadata = make('div', 'video-card-meta');
  const focus = renderTagSection('Project Focus', project.focus, 'Project focus has not been documented yet.');
  const support = make('div', 'video-card-meta-support');
  support.append(
    renderTagSection('Tools Used', project.tools, 'No tools are confirmed in the available project information.'),
    renderTextSection('My Contribution', project.contribution || 'Contribution details to be confirmed by Shiva.')
  );
  metadata.append(focus, support);
  body.append(metadata);

  if (project.details) {
    const disclosure = make('details', 'video-card-disclosure');
    disclosure.append(make('summary', '', 'View Project Details'));
    disclosure.append(make('p', '', project.details));
    body.append(disclosure);
  }

  card.append(frame, body);
  return card;
}

function renderGallery(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.videos)) throw new Error('Invalid video gallery data.');
  const cards = data.videos.map(renderVideo);
  grid.replaceChildren(...cards);

  const categories = [...new Set(data.videos.map(video => video.category))];
  const filterOptions = ['All videos', ...categories];
  filters.replaceChildren();
  for (const category of filterOptions) {
    const button = make('button', '', category);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(category === 'All videos'));
    button.addEventListener('click', () => {
      cards.forEach(card => {
        const hidden = category !== 'All videos' && card.dataset.category !== category;
        card.hidden = hidden;
        if (hidden) card.querySelector('video').pause();
      });
      for (const option of filters.children) option.setAttribute('aria-pressed', String(option === button));
    });
    filters.append(button);
  }
  status.hidden = true;
}

fetch('data/video-gallery.json', { cache: 'no-store' })
  .then(response => {
    if (!response.ok) throw new Error('Project films could not be loaded.');
    return response.json();
  })
  .then(renderGallery)
  .catch(error => {
    status.textContent = error.message;
    status.hidden = false;
  });
