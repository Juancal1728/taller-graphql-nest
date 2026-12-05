import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { UserModule } from '../user/user.module';
import { FridgeItem } from './entities/fridge-item.entity';
import { FridgeResolver } from './fridge.resolver';
import { FridgeService } from './fridge.service';

@Module({
  imports: [TypeOrmModule.forFeature([FridgeItem]), CatalogModule, UserModule],
  providers: [FridgeService, FridgeResolver],
})
export class FridgeModule {}
