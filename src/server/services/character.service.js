import characterRepo from "../repositories/character.repo.js";
import { SHOP_ONLY_CHARACTER_NAMES } from "../../shared/characterCatalog.js";

const characterService = {

  async getCharacters({ starterOnly = false } = {}){

    const characters = await characterRepo.getAllCharacters();

    return {
      success: true,
      characters: starterOnly
        ? characters.filter(char => !Number(char.shop_only) && !SHOP_ONLY_CHARACTER_NAMES.includes(char.name))
        : characters
    };

  },

  async createCharacter(user_id, character_id, name){

    if(!user_id || !character_id || !name){
      return {
        success:false,
        message:"Thiếu dữ liệu"
      };
    }

    const { characters } = await this.getCharacters({ starterOnly: true });
    if (!characters.some(character => Number(character.id) === Number(character_id))) {
      return { success: false, message: "Nhân vật này không nằm trong bộ nhân vật khởi đầu." };
    }

    await characterRepo.updateUserName(user_id, name);

    await characterRepo.insertUserCharacter(user_id, character_id);

    await characterRepo.setActiveCharacter(user_id, character_id);

    await characterRepo.setOldPlayer(user_id);

    return {
      success:true,
      message:"Tạo nhân vật thành công"
    };
  },

  async getCharactersByUser(user_id){

    return await characterRepo.getCharactersByUser(user_id);

  },

  async getOwnedCharactersForBag(user_id) {
    if (!user_id) {
      return {
        success: false,
        message: "Thiếu user_id",
        data: []
      };
    }

    const characters = await characterRepo.getOwnedCharactersForBag(user_id);

    return {
      success: true,
      data: characters
    };
  },

  async getOwnedSkinsForBag(user_id, character_id) {
    if (!user_id || !character_id) {
      return {
        success: false,
        message: "Thiếu dữ liệu",
        data: []
      };
    }

    const skins = await characterRepo.getOwnedSkinsForBag(user_id, character_id);

    return {
      success: true,
      data: skins
    };
  }
};

export default characterService;
