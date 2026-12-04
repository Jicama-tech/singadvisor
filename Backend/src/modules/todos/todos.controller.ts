import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { TodosService } from './todos.service';
import { CreateTodoDto, UpdateTodoDto } from './dto/todo.dto';

/** The member's Google ID token travels in `x-member-credential`: it is a
 * per-request proof of identity, verified on every call by TodosService. */
@Controller('todos')
export class TodosController {
  constructor(private readonly service: TodosService) {}

  @Get()
  list(@Headers('x-member-credential') cred?: string) {
    return this.service.list(cred);
  }

  @Get('unfinished')
  unfinished(@Headers('x-member-credential') cred?: string) {
    return this.service.unfinished(cred);
  }

  @Post()
  create(@Headers('x-member-credential') cred: string | undefined, @Body() dto: CreateTodoDto) {
    return this.service.create(cred, dto);
  }

  @Patch(':id')
  update(@Headers('x-member-credential') cred: string | undefined, @Param('id') id: string, @Body() dto: UpdateTodoDto) {
    return this.service.update(cred, id, dto);
  }

  @Delete(':id')
  remove(@Headers('x-member-credential') cred: string | undefined, @Param('id') id: string) {
    return this.service.remove(cred, id);
  }
}
