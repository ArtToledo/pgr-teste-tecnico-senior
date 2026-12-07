import { Global, Module } from '@nestjs/common';
import { AppConfigService } from './app-config.service';
import { carregarConfiguracao } from './configuracao';

@Global()
@Module({
  providers: [
    {
      provide: AppConfigService,
      useFactory: () => new AppConfigService(carregarConfiguracao(process.env)),
    },
  ],
  exports: [AppConfigService],
})
export class AppConfigModule {}
