import { Component } from '@angular/core';
import { HsaCheckerComponent } from './hsa-checker.component';

@Component({
  imports: [HsaCheckerComponent],
  selector: 'app-root',
  template: '<app-hsa-checker />',
})
export class App {}
