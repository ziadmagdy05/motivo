import { Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: '/vehicles-live',
  transports: ['websocket'],
})
export class VehiclesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger('VehiclesGateway');

  @WebSocketServer()
  server: Namespace;

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  notifyChanged(vehicleId: string, action: string) {
    const data = {
      vehicleId,
      action,
      timestamp: new Date().toISOString(),
    };

    this.logger.log(`Broadcasting: ${JSON.stringify(data)}`);

    this.server.emit('vehicleUpdated', data);
  }
}