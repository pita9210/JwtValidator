import { 
  JWTHeader, 
  JWTPayload, 
  //DecodedJWT,
  ValidationResult, 
  ExpirationInfo, 
  AlertType,
  //JWTAlgorithm 
} from '../types/jwt.types';

declare global {
  interface Window {
    electronAPI?: {
      version: string;
      platform: string;
    };
  }
}

/**
 * Clase principal para manejar la lógica de JWT
 */
class JWTDecoder {
  private currentHeader: JWTHeader | null = null;
  private currentPayload: JWTPayload | null = null;
  private currentSignature: string = '';
  
  // Elementos del DOM
  private readonly tokenInput: HTMLTextAreaElement;
  private readonly secretInput: HTMLInputElement;
  private readonly validateBtn: HTMLButtonElement;
  private readonly toggleSecretBtn: HTMLButtonElement;
  private readonly headerOutput: HTMLPreElement;
  private readonly payloadOutput: HTMLPreElement;
  private readonly signatureOutput: HTMLPreElement;
  private readonly errorAlert: HTMLDivElement;
  private readonly validationAlert: HTMLDivElement;
  private readonly expirationAlert: HTMLDivElement;
  private readonly copyHeaderBtn: HTMLButtonElement;
  private readonly copyPayloadBtn: HTMLButtonElement;
  private readonly copySignatureBtn: HTMLButtonElement;

  constructor() {
    // Inicializar elementos del DOM
    this.tokenInput = this.getElement<HTMLTextAreaElement>('tokenInput');
    this.secretInput = this.getElement<HTMLInputElement>('secretInput');
    this.validateBtn = this.getElement<HTMLButtonElement>('validateBtn');
    this.toggleSecretBtn = this.getElement<HTMLButtonElement>('toggleSecret');
    this.headerOutput = this.getElement<HTMLPreElement>('headerOutput');
    this.payloadOutput = this.getElement<HTMLPreElement>('payloadOutput');
    this.signatureOutput = this.getElement<HTMLPreElement>('signatureOutput');
    this.errorAlert = this.getElement<HTMLDivElement>('errorAlert');
    this.validationAlert = this.getElement<HTMLDivElement>('validationAlert');
    this.expirationAlert = this.getElement<HTMLDivElement>('expirationAlert');
    this.copyHeaderBtn = this.getElement<HTMLButtonElement>('copyHeader');
    this.copyPayloadBtn = this.getElement<HTMLButtonElement>('copyPayload');
    this.copySignatureBtn = this.getElement<HTMLButtonElement>('copySignature');

    this.initializeEventListeners();
  }

  private getElement<T extends HTMLElement>(id: string): T {
    const element = document.getElementById(id) as T;
    if (!element) {
      throw new Error(`Elemento con id "${id}" no encontrado`);
    }
    return element;
  }

  private initializeEventListeners(): void {
    this.tokenInput.addEventListener('input', () => this.decodeToken());
    this.validateBtn.addEventListener('click', () => this.validateSignature());
    this.toggleSecretBtn.addEventListener('click', () => this.toggleSecretVisibility());
    this.copyHeaderBtn.addEventListener('click', () => this.copyToClipboard('header'));
    this.copyPayloadBtn.addEventListener('click', () => this.copyToClipboard('payload'));
    this.copySignatureBtn.addEventListener('click', () => this.copyToClipboard('signature'));
  }

  /**
   * Decodifica una cadena Base64URL
   */
  private base64UrlDecode(str: string): any {
    try {
      let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4) {
        base64 += '=';
      }
      const decoded = decodeURIComponent(escape(atob(base64)));
      return JSON.parse(decoded);
    } catch (error) {
      throw new Error('Formato Base64URL inválido');
    }
  }

  /**
   * Decodifica un JWT completo
   */
  public decodeToken(): void {
    console.log('Decodificando token...');
    const token = this.tokenInput.value.trim();
    
    // Limpiar alertas
    this.clearAlerts();

    if (!token) {
      this.resetOutputs();
      return;
    }

    try {
      const parts = token.split('.');
      
      if (parts.length !== 3) {
        throw new Error('El JWT debe tener exactamente 3 partes separadas por puntos');
      }

      const [headerPart, payloadPart, signaturePart] = parts;

      // Decodificar header y payload
      this.currentHeader = this.base64UrlDecode(headerPart) as JWTHeader;
      this.currentPayload = this.base64UrlDecode(payloadPart) as JWTPayload;
      this.currentSignature = signaturePart;

      // Mostrar resultados
      this.displayResults();
      this.checkExpiration();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      this.showAlert(this.errorAlert, errorMessage, 'error');
      this.resetOutputs();
    }
  }

  /**
   * Muestra los resultados decodificados
   */
  private displayResults(): void {
    if (this.currentHeader) {
      this.headerOutput.textContent = JSON.stringify(this.currentHeader, null, 2);
      this.copyHeaderBtn.style.display = 'flex';
    }

    if (this.currentPayload) {
      this.payloadOutput.textContent = JSON.stringify(this.currentPayload, null, 2);
      this.copyPayloadBtn.style.display = 'flex';
    }

    if (this.currentSignature) {
      this.signatureOutput.textContent = this.currentSignature;
      this.copySignatureBtn.style.display = 'flex';
    }
  }

  /**
   * Valida la firma del JWT usando HMAC-SHA256
   */
  public async validateSignature(): Promise<void> {
    const token = this.tokenInput.value.trim();
    const secret = this.secretInput.value;

    this.validationAlert.innerHTML = '';

    if (!token || !secret) {
      this.showAlert(this.validationAlert, 'Token y secreto requeridos para validar', 'error');
      return;
    }

    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Token inválido');
      }

      const [headerPart, payloadPart, signaturePart] = parts;
      const data = `${headerPart}.${payloadPart}`;

      // Crear clave HMAC
      const encoder = new TextEncoder();
      const keyData = encoder.encode(secret);
      
      const key = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );

      // Generar firma
      const signature = await crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(data)
      );

      // Convertir a Base64URL
      const signatureArray = new Uint8Array(signature);
      const base64Signature = btoa(String.fromCharCode(...signatureArray))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');

      // Comparar firmas
      const result: ValidationResult = {
        valid: base64Signature === signaturePart,
        message: ''
      };

      if (result.valid) {
        result.message = '✓ Firma válida - El token es auténtico';
        this.showAlert(this.validationAlert, result.message, 'success');
      } else {
        result.message = '✗ Firma inválida - El token ha sido modificado o el secreto es incorrecto';
        this.showAlert(this.validationAlert, result.message, 'error');
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al validar';
      this.showAlert(this.validationAlert, `Error: ${errorMessage}`, 'error');
    }
  }

  /**
   * Verifica si el token ha expirado
   */
  private checkExpiration(): void {
    if (!this.currentPayload || !this.currentPayload.exp) {
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    const exp = this.currentPayload.exp;
    const expired = exp < now;
    const expDate = new Date(exp * 1000).toLocaleString('es-ES', {
      dateStyle: 'long',
      timeStyle: 'medium'
    });

    const expirationInfo: ExpirationInfo = {
      expired,
      expDate,
      expiresIn: expired ? 0 : exp - now
    };

    if (expired) {
      const message = `<strong>⚠ Token Expirado</strong><br>Expiró el: ${expDate}`;
      this.showAlert(this.expirationAlert, message, 'error');
    } else {
      const hoursLeft = Math.floor(expirationInfo.expiresIn! / 3600);
      const message = `<strong>✓ Token Válido</strong><br>Expira el: ${expDate}<br>Tiempo restante: ${hoursLeft}h`;
      this.showAlert(this.expirationAlert, message, 'success');
    }
  }

  /**
   * Muestra una alerta en el elemento especificado
   */
  private showAlert(element: HTMLElement, message: string, type: AlertType): void {
    const icons: Record<AlertType, string> = {
      error: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
      success: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
      warning: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
      info: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
    };

    element.innerHTML = `
      <div class="alert alert-${type}">
        ${icons[type]}
        <span>${message}</span>
      </div>
    `;
  }

  /**
   * Limpia todas las alertas
   */
  private clearAlerts(): void {
    this.errorAlert.innerHTML = '';
    this.validationAlert.innerHTML = '';
    this.expirationAlert.innerHTML = '';
  }

  /**
   * Resetea las salidas a su estado inicial
   */
  private resetOutputs(): void {
    this.headerOutput.textContent = '// Header aparecerá aquí';
    this.payloadOutput.textContent = '// Payload aparecerá aquí';
    this.signatureOutput.textContent = '// Signature aparecerá aquí';
    
    this.currentHeader = null;
    this.currentPayload = null;
    this.currentSignature = '';
    
    this.copyHeaderBtn.style.display = 'none';
    this.copyPayloadBtn.style.display = 'none';
    this.copySignatureBtn.style.display = 'none';
  }

  /**
   * Alterna la visibilidad del campo secreto
   */
  private toggleSecretVisibility(): void {
    const type = this.secretInput.type === 'password' ? 'text' : 'password';
    this.secretInput.type = type;
  }

  /**
   * Copia contenido al portapapeles
   */
  private async copyToClipboard(type: 'header' | 'payload' | 'signature'): Promise<void> {
    let textToCopy: string = '';
    let button: HTMLButtonElement | null = null;

    switch (type) {
      case 'header':
        textToCopy = this.currentHeader ? JSON.stringify(this.currentHeader, null, 2) : '';
        button = this.copyHeaderBtn;
        break;
      case 'payload':
        textToCopy = this.currentPayload ? JSON.stringify(this.currentPayload, null, 2) : '';
        button = this.copyPayloadBtn;
        break;
      case 'signature':
        textToCopy = this.currentSignature;
        button = this.copySignatureBtn;
        break;
    }

    if (!textToCopy || !button) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      
      const span = button.querySelector('span');
      if (span) {
        const originalText = span.textContent;
        span.textContent = 'Copiado ✓';
        
        setTimeout(() => {
          span.textContent = originalText;
        }, 2000);
      }
    } catch (error) {
      console.error('Error al copiar:', error);
    }
  }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  new JWTDecoder();
  console.log('JWT Decoder TypeScript - Aplicación inicializada');
});
