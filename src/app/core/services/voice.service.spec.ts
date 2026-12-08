import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { VoiceService } from './voice.service';

describe('VoiceService', () => {
  let service: VoiceService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [VoiceService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VoiceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should PATCH draft to the expected voice endpoint', () => {
    service.patchDraft(42, { overlayPrompt: 'prompt rioplatense' }).subscribe();

    const request = httpMock.expectOne((req) => {
      return (
        req.method === 'PATCH' &&
        req.url.endsWith('/api/voice/agents/42/channel-configs/voice/')
      );
    });

    expect(request.request.body).toEqual({ overlayPrompt: 'prompt rioplatense' });
    request.flush({
      id: 1,
      agent: 42,
      enabled: true,
      draft: { overlayPrompt: 'prompt rioplatense' },
    });
  });
});
