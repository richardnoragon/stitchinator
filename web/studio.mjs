// Task navigation moves existing controls without replacing their event handlers.
export function mountStudio({ getProject, getPiece, pendingItems }) {
  const $ = id => document.getElementById(id);
  const main = document.querySelector('main');
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const bar = make('div', '', 'studio-bar');
  const context = make('strong'); context.id = 'studioContext';
  const saved = make('span', 'Loading…'); saved.id = 'studioSaved'; saved.setAttribute('role', 'status');
  const pending = make('div', '', 'studio-pending'); pending.id = 'studioPending';
  const nav = make('nav', '', 'studio-nav'); nav.setAttribute('aria-label', 'Studio tasks');
  bar.append(context, saved, nav, pending); main.before(bar);
  const views = new Map();
  for (const [id, label] of [['start','Start'],['design','Design'],['patterns','Patterns'],['make','Make'],['yarn','Yarn'],['assemble','Assemble'],['projects','Projects'],['export','Export'],['settings','Settings']]) {
    const panel = make('div', '', 'studio-view'); panel.id = `studio-${id}`; panel.hidden = true;
    const heading = make('h2', label); heading.tabIndex = -1; panel.append(heading); main.append(panel);
    const button = make('button', label); button.type = 'button'; button.id = `task-${id}`;
    button.setAttribute('aria-controls', panel.id); button.onclick = () => show(id, true); nav.append(button);
    views.set(id, { panel, button, heading });
  }
  function move(id, view, wholeSection = true) {
    const target = $(id); if (!target) throw Error(`Missing studio control: ${id}`);
    const element = wholeSection ? target.closest('section') : target;
    views.get(view).panel.append(element); return element;
  }
  for (const [id,view] of [['inventoryPanel','yarn'],['backupStatus','settings'],['newProjectName','projects'],['pieceSelect','projects'],['yarnPlanningStatus','yarn'],['bandStatus','yarn'],['usageStatus','yarn'],['progressStatus','make'],['name','design'],['estimate','yarn'],['chart','design'],['addPhoto','projects'],['previewBag','assemble'],['projectCraft','settings'],['terminology','settings'],['assemblyCanvas','assemble'],['amigurumiSection','design'],['radialSection','design'],['revisionStatus','projects'],['exportStatus','export'],['instructions','design'],['fabric','design']]) move(id,view);
  // A single pattern destination, with sources clearly separated.
  const piecePicker = $('pieceSelect').closest('label'); piecePicker.classList.add('studio-piece-picker');
  const contextRow=make('div','','studio-context-row');contextRow.append(context,saved,piecePicker);bar.insertBefore(contextRow,nav);
  const estimateSection=make('section');estimateSection.append(make('h2','Project yarn estimate'),$('estimateProject'),$('projectEstimate'));views.get('yarn').panel.append(estimateSection);
  views.get('settings').panel.append($('textSize').closest('label'));
  const projectSection=$('newProjectName').closest('section');
  projectSection.querySelector('h2').after($('name').closest('label'));
  projectSection.append($('projectDescription').closest('details'));
  const patterns = views.get('patterns').panel;
  patterns.append(make('p', 'Choose a source, add a pattern to this project, then fill your chart with its repeat.'));
  const shared = move('pictureLibraryPanel','patterns',false); shared.open = true;
  shared.querySelector('summary').textContent = 'Shared library';
  const local = $('patternName').closest('details');
  local.querySelector('summary').textContent = 'This project'; local.open = true;
  patterns.append(local);
  const source=$('patternSource').closest('details');source.querySelector('summary').textContent='Another project';patterns.append(source);
  const sourceNav=make('nav','','studio-nav');sourceNav.setAttribute('aria-label','Pattern sources');patterns.insertBefore(sourceNav,shared);
  for(const [label,panel] of [['Shared library',shared],['This project',local],['Another project',source]]) {
    panel.open=true;const button=make('button',label);button.type='button';sourceNav.append(button);
    button.onclick=()=>{for(const item of [shared,local,source])item.hidden=item!==panel;for(const item of sourceNav.children)item.setAttribute('aria-pressed',String(item===button));};
  }
  sourceNav.firstChild.click();
  // Painting/positioning is a chart tool, independent of pattern browsing.
  const chartSection = $('chart').closest('section');
  chartSection.querySelector('.toolbar').append($('chartTool').closest('label'));
  const chartScroll=chartSection.querySelector('.chartScroll');
  const stitchTools=make('div','','studio-stitch-tools');stitchTools.append($('stitchFamily').closest('label'),$('palette'));chartScroll.before(stitchTools);
  chartScroll.after($('snapEnabled').closest('details'));
  const editorLabel = make('label', 'Editor');
  const editor = make('select'); editor.id = 'studioEditor';
  for (const [value,label] of [['grid','Rectangular chart'],['radial','Radial sample'],['amigurumi','Amigurumi rounds']]) editor.add(new Option(label,value));
  editorLabel.append(editor);const editorToolbar=make('div','','studio-editor-toolbar');editorToolbar.append(editorLabel,$('undo').closest('.actions'));views.get('design').heading.after(editorToolbar);
  const dimensions=$('width').closest('section');
  dimensions.querySelector('h2').textContent='Piece shape and dimensions';
  const details=make('details');details.append(make('summary','Piece shape and dimensions'));dimensions.before(details);details.append(dimensions);
  const gridSection = $('chart').closest('section'), radial = $('radialSection'), ami = $('amigurumiSection');
  let editorKind = 'grid', pieceId, pendingSignature;
  function selectEditor(kind) {
    editorKind = kind; editor.value = kind;
    if(pieceId) try{localStorage.setItem(`stitchinator-editor-${pieceId}`,kind);}catch{ /* optional preference */ }
    details.classList.toggle('studio-concealed',kind==='amigurumi');
    gridSection.classList.toggle('studio-concealed', kind !== 'grid');
    radial.classList.toggle('studio-concealed', kind !== 'radial');
    ami.classList.toggle('studio-concealed', kind !== 'amigurumi');
    $('instructions').closest('section').classList.toggle('studio-concealed', kind !== 'grid');
    $('fabric').closest('section').classList.toggle('studio-concealed', kind === 'amigurumi');
  }
  views.get('design').panel.insertBefore(gridSection,details);
  editor.onchange = () => { selectEditor(editor.value); update(); };
  const start = views.get('start').panel;
  start.append(make('p', 'What would you like to do? These choices open a workspace; your current project stays available.'));
  for (const [label, text, action] of [
    ['Create a chart','Paint stitches in a rectangular or radial sample.',()=>{show('design');selectEditor('grid');}],
    ['Start from a pattern','Browse shared samples or reuse a project pattern.',()=>show('patterns')],
    ['Import amigurumi instructions','Review written rounds from text, PDF or a photo.',()=>{show('design');selectEditor('amigurumi');}],
  ]) {
    const card = make('div','','studio-start-card'); const button = make('button',label);
    button.onclick=()=>{action();update();}; card.append(button,make('p',text)); start.append(card);
  }
  start.append(make('p','Already working on something? Choose Make for progress, Yarn for estimates, or Projects to open another project.'));
  function show(id, focus = false) {
    if (!views.has(id)) return;
    for (const [key, view] of views) {
      view.panel.hidden = key !== id;
      view.button.setAttribute('aria-pressed',String(key === id));
    }
    if (focus) views.get(id).heading.focus();
    try { localStorage.setItem('stitchinator-task',id); } catch { /* optional preference */ }
    update();
  }
  function reveal(target) {
    const element = typeof target === 'string' ? $(target) : target;
    if (!element) return;
    if(patterns.contains(element)) {
      const panels=[shared,local,source]; const panel=panels.find(panel=>panel.contains(element));
      if(panel)sourceNav.children[panels.indexOf(panel)].click();
    }
    const view = element.closest('.studio-view');
    if (view) show(view.id.replace('studio-',''));
    if (gridSection.contains(element)) selectEditor('grid');
    if (radial.contains(element)) selectEditor('radial');
    if (ami.contains(element)) selectEditor('amigurumi');
    for(let parent=element;parent;parent=parent.parentElement) if(parent.tagName==='DETAILS') parent.open=true;
  }
  document.addEventListener('studio-reveal',event=>reveal(event.detail));
  function update() {
    const project = getProject(), piece = getPiece();
    const nextPieceId=`${project.id}:${piece.id}`;
    if (nextPieceId !== pieceId) {
      pieceId=nextPieceId;let preferred=piece.amigurumi?'amigurumi':'grid';
      try{preferred=localStorage.getItem(`stitchinator-editor-${pieceId}`)||preferred;}catch{ /* optional preference */ }
      selectEditor(['grid','radial','amigurumi'].includes(preferred)?preferred:'grid');
    }
    editor.options[1].disabled = project.craft === 'knitting';
    if (project.craft === 'knitting' && editorKind === 'radial') selectEditor('grid');
    context.textContent = `${project.fields.name || 'Untitled project'} → ${piece.name} · ${editor.options[editor.selectedIndex].text}`;
    const items=pendingItems();
    const signature=JSON.stringify(items);
    if(signature!==pendingSignature) {
      pendingSignature=signature;pending.replaceChildren();pending.hidden=items.length===0;
      if(items.length) {
        pending.append(make('span','Review pending edits or wait for processing before switching projects or exporting. '));
        for(const {target,label} of items) {
          const button=make('button',label);button.onclick=()=>{reveal(target);$(target).scrollIntoView({block:'center'});$(target).focus();};pending.append(button);
        }
      }
    }
  }
  const status = $('status');
  const syncStatus=()=>{
    const text=status.textContent;
    if(/^(Loading|Saved locally|Saving|Unsaved changes|Save failed)|Autosave disabled/.test(text)) saved.textContent=text;
    else if(text==='Local project restored.') saved.textContent='Saved locally';
  };
  new MutationObserver(syncStatus).observe(status,{childList:true,subtree:true,characterData:true});syncStatus();
  new MutationObserver(update).observe(main,{childList:true,subtree:true,characterData:true});
  for(const event of ['input','change','click']) document.addEventListener(event,()=>setTimeout(update,0));
  // Long technical explanations remain available beside their own controls.
  for (const section of document.querySelectorAll('.studio-view > section')) {
    const paragraphs=[...section.children].filter(el=>el.tagName==='P'&&!el.id&&!el.hasAttribute('role')&&el.textContent.length>240);
    if(paragraphs.length){const details=make('details');details.append(make('summary','Details and limitations'));for(const paragraph of paragraphs)details.append(paragraph);section.append(details);}
  }
  for(const section of document.querySelectorAll('main > aside > section, main > .workspace > section')) views.get('projects').panel.append(section);
  document.querySelector('main > aside').remove(); document.querySelector('main > .workspace').remove();
  document.querySelector('.notice').textContent='Internal prototype · Projects save automatically on this computer. Previewed changes require Apply.';
  for(const id of ['pieceName','pieceQuantity']) $(id).addEventListener('change',()=>{
    const piece=getPiece();if($('pieceName').value!==piece.name||Number($('pieceQuantity').value)!==piece.quantity)$('savePiece').click();
  });
  for(const id of ['projectDescription','projectTags','projectFolder']) $(id).addEventListener('change',()=> $('saveMetadata').click());
  for(const [id,label] of [['bandStatus','Advanced: yarn bands and lot allocations']]) {
    const section=$(id).closest('section'), fold=make('details');fold.append(make('summary',label));section.before(fold);fold.append(section);
  }
  $('amiCanvas').before(make('p','Approximate shape preview. Review round instructions and measured gauge.','hint'));
  const mesh=make('details');mesh.append(make('summary','Advanced: 3D mesh export'));$('amiExportOBJ').before(mesh);mesh.append($('amiExportOBJ'),$('amiExportSTL'));
  let initial='start';try{initial=localStorage.getItem('stitchinator-task')||'start';}catch{}
  show(views.has(initial)?initial:'start');
  return {update,reveal,show};
}
