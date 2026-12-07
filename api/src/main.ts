import { Logger } from '@nestjs/common';
import { AppConfigService } from '@/config';
import { criarApp } from './bootstrap';

async function iniciar(): Promise<void> {
  const app = await criarApp();
  const config = app.get(AppConfigService);

  await app.listen(config.porta, '0.0.0.0');

  new Logger('Bootstrap').log(`API ouvindo em ${config.porta} (${config.nodeEnv})`);
}

void iniciar();
