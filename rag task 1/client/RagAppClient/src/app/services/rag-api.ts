import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AskResponse } from '../models/rag.models';

@Injectable({
  providedIn: 'root',
})
export class RagApiService {
  private http = inject(HttpClient);

  // если хочешь, вынеси в environment
  private readonly baseUrl = 'http://localhost:8000/api';

  ask(question: string, topK: number = 4): Observable<AskResponse> {
    return this.http.post<AskResponse>(`${this.baseUrl}/ask`, {
      question,
      top_k: topK,
    });
  }
}
