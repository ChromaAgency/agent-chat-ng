import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { VoiceService } from '../../../../core/services/voice.service';
import {
  VOICE_ROOM_FACTORY,
  VoiceTestTabComponent,
} from './voice-test-tab.component';

class FakeVoiceService {
  startWebTest() {
    return of({
      conversationId: 12,
      serverUrl: 'wss://livekit.example.com',
      token: 'token-demo',
      roomName: 'sala-demo',
    });
  }

  getConversation() {
    return of({
      id: 12,
      messages: [{ id: '1', role: 'assistant' as const, text: 'Hola', timestamp: new Date().toISOString() }],
    });
  }
}

class FakeRoom {
  localParticipant = {
    setMicrophoneEnabled: vi.fn().mockResolvedValue(undefined),
  };
  connect = vi.fn().mockResolvedValue(undefined);
  disconnect = vi.fn();
  on = vi.fn();
}

describe('VoiceTestTabComponent', () => {
  it('starts web test and connects to room', async () => {
    const fakeRoom = new FakeRoom();

    TestBed.configureTestingModule({
      imports: [VoiceTestTabComponent],
      providers: [
        { provide: VoiceService, useClass: FakeVoiceService },
        { provide: VOICE_ROOM_FACTORY, useValue: () => fakeRoom },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? '42' : null),
              },
            },
            parent: null,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(VoiceTestTabComponent);
    const component = fixture.componentInstance;

    await component.startWebTest();

    expect(fakeRoom.connect).toHaveBeenCalledWith('wss://livekit.example.com', 'token-demo');
    expect(fakeRoom.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(true);
    expect(component.errorMessage()).toBeNull();
    expect(component.session()?.conversationId).toBe(12);
  });
});
