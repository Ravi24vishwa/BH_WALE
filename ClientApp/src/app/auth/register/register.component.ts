import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthShellComponent } from '../auth-shell/auth-shell.component';
import { AuthService } from '../auth.service';

const passwordsMatchValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const password = group.get('password')?.value as string | undefined;
  const confirmPassword = group.get('confirmPassword')?.value as string | undefined;
  if (!password || !confirmPassword) {
    return null;
  }
  return password === confirmPassword ? null : { passwordMismatch: true };
};

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, AuthShellComponent],
  templateUrl: './register.component.html',
  styleUrl: '../auth-form.scss',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly isSubmitting = signal(false);
  readonly submitted = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator },
  );

  private readonly passwordValue = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });

  readonly strengthScore = computed(() => {
    const value = this.passwordValue();
    if (!value) {
      return 0;
    }
    let score = 0;
    if (value.length >= 8) score++;
    if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;
    return score;
  });

  readonly strengthLabel = computed(() => {
    const score = this.strengthScore();
    if (score === 0) return 'Use at least 8 characters';
    if (score <= 2) return 'Weak — add uppercase, numbers, or symbols';
    if (score === 3) return 'Good password';
    return 'Strong password';
  });

  togglePasswordVisibility(field: 'password' | 'confirm'): void {
    if (field === 'password') {
      this.showPassword.update((visible) => !visible);
    } else {
      this.showConfirmPassword.update((visible) => !visible);
    }
  }

  hasError(
    controlName: 'fullName' | 'email' | 'password' | 'confirmPassword',
    errorCode?: string,
  ): boolean {
    const control = this.form.controls[controlName];
    const show = control.invalid && (control.touched || control.dirty || this.submitted());
    return errorCode ? show && control.hasError(errorCode) : show;
  }

  hasMismatchError(): boolean {
    const confirm = this.form.controls.confirmPassword;
    return (
      this.form.hasError('passwordMismatch') &&
      (confirm.touched || confirm.dirty || this.submitted())
    );
  }

  onSubmit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);

    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const { fullName, email, password } = this.form.getRawValue();

    this.authService
      .register({ fullName: fullName.trim(), email: email.trim(), password })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.errorMessage.set(
            AuthService.extractErrorMessage(err, 'Registration failed. Please try again.'),
          );
        },
      });
  }
}
