// Interactive Media Gallery & Lightbox Controller

export class GalleryController {
  constructor(galleryContainer, modalElement) {
    this.container = galleryContainer;
    this.modal = modalElement;
    this.items = [];
    this.activeItem = null;
  }

  addItem(item) {
    this.items.unshift(item);
    this.render();
  }

  removeItem(id) {
    const item = this.items.find(i => i.id === id);
    if (item && item.url) {
      URL.revokeObjectURL(item.url);
    }
    this.items = this.items.filter(i => i.id !== id);
    this.render();

    if (this.activeItem && this.activeItem.id === id) {
      this.closeModal();
    }
  }

  render() {
    if (!this.container) return;

    if (this.items.length === 0) {
      this.container.innerHTML = `
        <div class="empty-gallery">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
            <circle cx="9" cy="9" r="2"/>
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
          </svg>
          <p>No snapshots or clips captured yet</p>
          <span>Use shutter or record button to capture media</span>
        </div>
      `;
      return;
    }

    this.container.innerHTML = this.items.map(item => `
      <div class="gallery-card" data-id="${item.id}">
        ${item.type === 'image' 
          ? `<img src="${item.url}" alt="Snapshot ${item.timestamp}">` 
          : `<video src="${item.url}" muted preload="metadata"></video>
             <div class="play-icon-badge">
               <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
             </div>`
        }
        <div class="card-overlay">
          <span class="card-time">${item.timestamp}</span>
          <div class="card-actions">
            <button class="btn-card-action btn-view" title="Preview" data-id="${item.id}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
            </button>
            <button class="btn-card-action btn-download" title="Download" data-id="${item.id}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
            <button class="btn-card-action btn-delete" title="Delete" data-id="${item.id}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    // Attach Event Listeners to cards
    this.container.querySelectorAll('.btn-view, img, video').forEach(el => {
      el.addEventListener('click', (e) => {
        const card = e.target.closest('.gallery-card');
        if (card) {
          const id = card.dataset.id;
          this.openModal(id);
        }
      });
    });

    this.container.querySelectorAll('.btn-download').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = e.target.dataset.id;
        this.downloadItem(id);
      });
    });

    this.container.querySelectorAll('.btn-delete').forEach(el => {
      el.stopPropagation();
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = e.target.dataset.id;
        this.removeItem(id);
      });
    });
  }

  downloadItem(id) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;

    const a = document.createElement('a');
    a.href = item.url;
    a.download = item.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  openModal(id) {
    const item = this.items.find(i => i.id === id);
    if (!item || !this.modal) return;

    this.activeItem = item;
    const mediaContainer = this.modal.querySelector('.modal-media-content');
    const titleEl = this.modal.querySelector('.modal-title');

    titleEl.textContent = `${item.type === 'image' ? 'Snapshot' : 'Recorded Clip'} — ${item.timestamp}`;

    if (item.type === 'image') {
      mediaContainer.innerHTML = `<img src="${item.url}" class="lightbox-img" alt="Captured Media">`;
    } else {
      mediaContainer.innerHTML = `<video src="${item.url}" class="lightbox-video" controls autoplay loop></video>`;
    }

    this.modal.style.display = 'flex';
  }

  closeModal() {
    if (!this.modal) return;
    this.modal.style.display = 'none';
    const mediaContainer = this.modal.querySelector('.modal-media-content');
    if (mediaContainer) {
      mediaContainer.innerHTML = '';
    }
    this.activeItem = null;
  }
}
