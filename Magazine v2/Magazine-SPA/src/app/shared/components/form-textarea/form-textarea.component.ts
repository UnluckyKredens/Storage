import { FormControlBase } from '../form-control-base';
import { booleanAttribute, Component, forwardRef, Input } from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-form-textarea',
  imports: [MatFormFieldModule, MatInputModule],
  templateUrl: './form-textarea.component.html',
  styleUrl: './form-textarea.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormTextareaComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => FormTextareaComponent),
      multi: true,
    },
  ],
})
export class FormTextareaComponent extends FormControlBase<string> implements Validator {
  @Input() rows = 3;
  @Input({ transform: booleanAttribute }) required = false;

  value = '';

  writeValue(value: string | null): void {
    this.value = value ?? '';
  }

  changeValue(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.updateValue(textarea.value);
  }

  validate(): ValidationErrors | null {
    if (this.disabled) return null;
    if (this.required && this.value.trim() === '') return { required: true };
    return null;
  }
}
