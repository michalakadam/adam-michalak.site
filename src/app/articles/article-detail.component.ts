import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { map, switchMap } from 'rxjs/operators';
import { ArticleService } from './article.service';
import { Observable, of } from 'rxjs';
import {MarkdownComponent} from "ngx-markdown";
import {AsyncPipe} from "@angular/common";
import { PageNotFoundComponent } from '../page-not-found/page-not-found.component';

@Component({
    selector: 'app-article-detail',
    templateUrl: './article-detail.component.html',
    styleUrls: ['./article-detail.component.scss'],
    standalone: true,
    imports: [
        MarkdownComponent,
        AsyncPipe,
        PageNotFoundComponent
    ]
})
export class ArticleDetailComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly articles = inject(ArticleService);
    article$!: Observable<{ md: string | null }>;

    ngOnInit(): void {
        this.article$ = this.route.paramMap.pipe(
            switchMap(params => this.articles.get(params.get('slug')!)),
            switchMap(meta => meta
                ? this.articles.loadMarkdown(meta.file).pipe(map(md => ({ md })))
                : of({ md: null })
            )
        );
    }
}