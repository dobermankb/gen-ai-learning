// src/app/components/rag-chat/rag-chat.component.ts
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RagApiService } from '../../services/rag-api';
import { AskResponse, RagDocument } from '../../models/rag.models';

@Component({
  selector: 'app-rag-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rag-chat.html',
  styleUrls: ['./rag-chat.scss'],
})
export class RagChatComponent {
  private api = inject(RagApiService);

  question = '';
  loading = signal(false);
  error = signal<string | null>(null);
  answer = signal<string | null>(null);
  documents = signal<RagDocument[]>([]);

  topK = 4;

  ask() {
    const q = this.question.trim();
    if (!q) {
      this.error.set('Please enter a question.');
      return;
    }

    this.error.set(null);
    this.answer.set(null);
    this.documents.set([]);
    this.loading.set(true);

    this.api.ask(q, this.topK).subscribe({
      next: (res: AskResponse) => {
        this.answer.set(res.answer);
        this.documents.set(res.documents);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('Request failed. Check if backend (FastAPI) is running.');
        this.loading.set(false);
      },
    });
  }
}
