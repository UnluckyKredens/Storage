import { FormControlBase } from '../form-control-base';
import { Component, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
  selector: 'app-form-checkbox',
  imports: [MatCheckboxModule],
  templateUrl: './form-checkbox.component.html',
  styleUrl: './form-checkbox.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormCheckboxComponent),
      multi: true,
    },
  ],
})
export class FormCheckboxComponent extends FormControlBase<boolean> {
  value = false;

  writeValue(value: boolean | null): void {
    this.value = Boolean(value);
  }

  changeValue(value: boolean): void {
    this.updateValue(value);
    this.touch();
  }
}
