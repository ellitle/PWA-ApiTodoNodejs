interface User {
  id: string;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

export interface CreateAccount {
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

export default User;