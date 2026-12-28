import { Component } from '@angular/core';

import {RouterOutlet} from "@angular/router";
import {TopBarComponent} from "./top-bar/top-bar.component";
import {PageFooterComponent} from "./page-footer/page-footer.component";

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true,
  imports: [RouterOutlet, TopBarComponent, PageFooterComponent],
})
export class AppComponent {}
