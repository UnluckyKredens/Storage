import { booleanAttribute, Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { FormSelectOption } from '../../models/ui/form-select-option.model';

type SelectValue = string | number | null | (string | number | null)[];

@Component({
  selector: 'app-form-select',
  imports: [MatFormFieldModule, MatSelectModule],
  templateUrl: './form-select.component.html',
  styleUrl: './form-select.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FormSelectComponent), multi: true }],
})
export class FormSelectComponent implements ControlValueAccessor {
  @Input() label = '';
  @Input() placeholder = 'Wybierz';
  @Input() emptyValue: string | number | null = '';
  @Input() options: FormSelectOption[] = [];
  @Input({ transform: booleanAttribute }) multiple = false;
  @Input({ transform: booleanAttribute }) required = false;
  @Input({ transform: booleanAttribute }) disabled = false;

  value: SelectValue = '';

  private onChange: (value: SelectValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: SelectValue): void {
    this.value = value ?? (this.multiple ? [] : this.emptyValue);
  }

  registerOnChange(fn: (value: SelectValue) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  changeValue(value: SelectValue): void {
    this.value = value;
    this.onChange(value);
  }

  touch(): void {
    this.onTouched();
  }
}
