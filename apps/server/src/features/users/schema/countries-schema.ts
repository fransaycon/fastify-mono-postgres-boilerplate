import { Type } from "typebox";

export const CountryItem = Type.Object({
  alpha2: Type.String(),
  alpha3: Type.String(),
  dialCode: Type.String(),
  name: Type.String(),
});

export const GetCountriesResponse = Type.Array(CountryItem);
