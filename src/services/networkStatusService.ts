import { Network } from '@capacitor/network';
import { BehaviorSubject } from 'rxjs';

class NetworkStatusService {
  private onlineStatus = new BehaviorSubject<boolean>(true);

  constructor() {
    this.init();
  }

  private async init() {
    const status = await Network.getStatus();
    this.onlineStatus.next(status.connected);

    Network.addListener('networkStatusChange', (status) => {
      this.onlineStatus.next(status.connected);
    });
  }

  public isOnline() {
    return this.onlineStatus.getValue();
  }

  public onStatusChange() {
    return this.onlineStatus.asObservable();
  }
}

export const networkStatusService = new NetworkStatusService();
