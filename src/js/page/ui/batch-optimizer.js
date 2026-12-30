/* eslint-disable no-await-in-loop -- Jobs share one cancellable worker and must run sequentially. */
/* eslint-disable no-control-regex -- Control characters must be removed from archive filenames. */
import { zipSync, strToU8 } from 'fflate';
import Svgo from '../svgo.js';
import { domReady } from '../utils.js';

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const MAX_TOTAL_SIZE = 20 * 1024 * 1024;
const formatSize = (bytes) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

export default class BatchOptimizer {
  constructor(getSettings) {
    this._getSettings = getSettings;
    this._svgo = new Svgo();
    this._running = false;
    this._files = [];
    this._zip = null;
    domReady.then(() => this._init());
  }

  _init() {
    this._dialog = document.querySelector('#batch-dialog');
    this._input = this._dialog.querySelector('#batch-input');
    this._status = this._dialog.querySelector('#batch-status');
    this._list = this._dialog.querySelector('#batch-list');
    this._run = this._dialog.querySelector('#batch-run');
    this._download = this._dialog.querySelector('#batch-download');
    document
      .querySelector('.studio-batch-open')
      .addEventListener('click', () => this._dialog.showModal());
    this._dialog
      .querySelector('#batch-close')
      .addEventListener('click', () => this._dialog.close());
    this._dialog
      .querySelector('#batch-pick')
      .addEventListener('click', () => this._input.click());
    this._input.addEventListener('change', () => this._onFiles());
    this._run.addEventListener('click', () => this._process());
    this._download.addEventListener('click', () => this._save());
  }

  _onFiles() {
    if (this._running) return;
    const files = Array.from(this._input.files);
    this._input.value = '';
    this._zip = null;
    this._download.disabled = true;
    this._run.disabled = true;
    this._list.replaceChildren();
    if (!files.length) return;
    if (
      files.length > 50 ||
      files.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_SIZE
    ) {
      this._files = [];
      this._status.textContent =
        'Chọn tối đa 50 file, tổng dung lượng không quá 20 MB.';
      return;
    }

    if (
      files.some(
        (file) => !/\.svg$/i.test(file.name) || file.size > MAX_FILE_SIZE,
      )
    ) {
      this._files = [];
      this._status.textContent = 'Chỉ nhận file .svg, mỗi file tối đa 4 MB.';
      return;
    }

    this._files = files;
    this._status.textContent = `Đã chọn ${files.length} file · ${formatSize(
      files.reduce((total, file) => total + file.size, 0),
    )}.`;
    for (const file of files)
      this._appendRow(file.name, formatSize(file.size), 'Chờ xử lý');
    this._run.disabled = false;
  }

  _appendRow(name, size, result) {
    const row = document.createElement('tr');
    for (const value of [name, size, result]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }

    this._list.append(row);
    return row;
  }

  async _process() {
    if (this._running || !this._files.length) return;
    this._running = true;
    this._run.disabled = true;
    this._download.disabled = true;
    this._dialog.querySelector('#batch-pick').disabled = true;
    this._list.replaceChildren();
    const entries = {};
    const usedNames = new Set();
    const settings = structuredClone(this._getSettings());
    let inputSize = 0;
    let outputSize = 0;
    let success = 0;
    for (let index = 0; index < this._files.length; index++) {
      const file = this._files[index];
      this._status.textContent = `Đang tối ưu ${index + 1}/${
        this._files.length
      }…`;
      try {
        const result = await this._svgo.process(await file.text(), settings);
        const bytes = strToU8(result.text);
        // Keep the original when optimization would increase its size.
        const original = new Uint8Array(await file.arrayBuffer());
        const chosen = bytes.length < original.length ? bytes : original;
        let name =
          file.name
            .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
            .replace(/^\.+/, '')
            .slice(0, 120) || 'image.svg';
        const base = name.replace(/\.svg$/i, '');
        let suffix = 1;
        while (usedNames.has(name.toLocaleLowerCase()))
          name = `${base}-${suffix++}.svg`;
        usedNames.add(name.toLocaleLowerCase());
        entries[name] = chosen;
        inputSize += original.length;
        outputSize += chosen.length;
        success++;
        const percent = original.length
          ? (1 - chosen.length / original.length) * 100
          : 0;
        this._appendRow(
          file.name,
          `${formatSize(original.length)} → ${formatSize(chosen.length)}`,
          `−${percent.toFixed(1)}%`,
        );
      } catch (error) {
        this._appendRow(
          file.name,
          formatSize(file.size),
          `Lỗi: ${error.message}`,
        );
      }
    }

    if (success) {
      this._zip = zipSync(entries, { level: 6 });
      this._download.disabled = false;
    }

    const saved = inputSize
      ? ((1 - outputSize / inputSize) * 100).toFixed(1)
      : '0.0';
    this._status.textContent = `Hoàn tất ${success}/${
      this._files.length
    } file · Tiết kiệm ${formatSize(inputSize - outputSize)} (${saved}%).`;
    this._running = false;
    this._run.disabled = false;
    this._dialog.querySelector('#batch-pick').disabled = false;
  }

  _save() {
    if (!this._zip) return;
    const url = URL.createObjectURL(
      new Blob([this._zip], { type: 'application/zip' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'svg-studio-optimized.zip';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
