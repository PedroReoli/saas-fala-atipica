// Serviço de WebSocket para Pro
import io, { Socket } from 'socket.io-client';

import { SOCKET_URL } from '../config/api';

type EventCallback = (data: any) => void;

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, EventCallback[]> = new Map();
  private isConnected = false;

  // Conectar ao WebSocket
  connect(professionalId: string, professionalName: string) {
    if (this.socket?.connected) {
      console.log('🔌 Socket já conectado');
      return;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    // Evento de conexão
    this.socket.on('connect', () => {
      console.log('✅ WebSocket conectado:', this.socket?.id);
      this.isConnected = true;

      // Autenticar
      this.socket?.emit('authenticate', {
        userId: professionalId,
        userType: 'professional',
        userName: professionalName,
      });

      // Entrar na room de profissionais
      this.socket?.emit('join-room', `professional_${professionalId}`);
    });

    // Evento de desconexão
    this.socket.on('disconnect', (reason: string) => {
      console.log('❌ WebSocket desconectado:', reason);
      this.isConnected = false;
    });

    // Evento de reconexão
    this.socket.on('reconnect', (attemptNumber: number) => {
      console.log(`🔄 Reconectado após ${attemptNumber} tentativas`);
      this.isConnected = true;

      // Re-autenticar
      this.socket?.emit('authenticate', {
        userId: professionalId,
        userType: 'professional',
        userName: professionalName,
      });

      // Re-entrar na room
      this.socket?.emit('join-room', `professional_${professionalId}`);
    });

    // Escutar eventos de progresso
    this.socket.on('progress-updated', (data: any) => {
      this.emit('progress-updated', data);
    });

    // Escutar eventos de jogo iniciado (paciente)
    this.socket.on('patient-game-started', (data: any) => {
      this.emit('patient-game-started', data);
    });

    // Escutar eventos de jogo completado (paciente)
    this.socket.on('patient-game-completed', (data: any) => {
      this.emit('patient-game-completed', data);
    });

    // Escutar eventos de usuário online
    this.socket.on('user-online', (data: any) => {
      this.emit('user-online', data);
    });

    // Escutar eventos de usuário offline
    this.socket.on('user-offline', (data: any) => {
      this.emit('user-offline', data);
    });
  }

  // Desconectar
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      console.log('👋 Socket desconectado');
    }
  }

  // Escutar evento
  on(event: string, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }

    this.listeners.get(event)?.push(callback);
  }

  // Emitir para listeners locais
  private emit(event: string, data: any) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(callback => callback(data));
  }

  // Remover listener
  off(event: string, callback?: EventCallback) {
    if (callback) {
      const callbacks = this.listeners.get(event) || [];
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    } else {
      // Remover todos os listeners do evento
      this.listeners.delete(event);
    }
  }

  // Verificar se está conectado
  isSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }
}

export const socketService = new SocketService();

