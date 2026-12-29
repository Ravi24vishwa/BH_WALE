import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../app.routes';
import { AuthService } from './auth.service';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';

describe('Authentication screens', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginComponent, RegisterComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('should require valid fields on login before submitting', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.onSubmit();
    fixture.detectChanges();

    expect(component.form.invalid).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Email address is required.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
  });

  it('should sign in and navigate to dashboard on valid login', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    component.form.setValue({
      email: 'alex@example.com',
      password: 'Password123!',
      rememberMe: true,
    });
    component.onSubmit();

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush({
      token: 'token-123',
      user: { id: '1', fullName: 'Alex Sharma', email: 'alex@example.com' },
      message: 'Signed in successfully.',
    });

    await fixture.whenStable();
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.currentUser()?.fullName).toBe('Alex Sharma');
    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should validate matching passwords on registration', () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.form.setValue({
      fullName: 'Alex Sharma',
      email: 'alex@example.com',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword!',
    });
    component.onSubmit();
    fixture.detectChanges();

    expect(component.form.hasError('passwordMismatch')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Passwords do not match.');
  });

  it('should register user and navigate to dashboard', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RegisterComponent);
    const component = fixture.componentInstance;

    component.form.setValue({
      fullName: 'Alex Sharma',
      email: 'alex@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    component.onSubmit();

    const req = httpMock.expectOne('/api/auth/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      fullName: 'Alex Sharma',
      email: 'alex@example.com',
      password: 'Password123!',
    });
    req.flush({
      token: 'token-456',
      user: { id: '2', fullName: 'Alex Sharma', email: 'alex@example.com' },
      message: 'Account created successfully.',
    });

    await fixture.whenStable();
    expect(authService.isAuthenticated()).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });
});
