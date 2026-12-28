import { Component, inject } from '@angular/core';
import { ArticleService } from './article.service';
import { Observable } from 'rxjs';
import { ArticleMeta } from './article.model';
import {RouterLink} from "@angular/router";
import {AsyncPipe} from "@angular/common";

@Component({
    selector: 'app-articles-list',
    templateUrl: './articles-list.component.html',
    styleUrls: ['./articles-list.component.scss'],
    standalone: true,
    imports: [
        RouterLink,
        AsyncPipe
    ]
})
export class ArticlesListComponent {
    private readonly articles = inject(ArticleService);
    articles$: Observable<ArticleMeta[]> = this.articles.list();
}